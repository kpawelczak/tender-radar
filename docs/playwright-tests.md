# Playwright tests

How to write a browser test here. They cover what a visitor does from start to finish, such as searching a list and opening a result. Single rules and edge cases belong in [unit tests](unit-tests.md), which are faster.

Every test runs at a desktop and a phone size, against the production build.

The examples are about an imaginary list of books. They show the pattern, not code in this repo.

## Structure

```
apps/web-e2e/src/
├── components/   book-list.component.ts   one class per Angular component
├── fixtures/     books.ts                 fixed test data
├── pages/        books.page.ts            one class per page
└── tests/        books.spec.ts            one file per feature
```

Tests say **what** happens. Pages and components know **how**: the locators and the clicks. When the HTML changes, one class changes and the tests stay as they are.

Create a class when a test first needs it, with only the methods the test uses.

## Pages and components

A component class gets its root locator and finds everything inside it. The root is the Angular selector, so one Angular component matches one test component.

```ts
export class BookList {
	readonly items: Locator;

	constructor(private readonly root: Locator) {
		this.items = root.locator('tr-book-card');
	}

	async openBook(title: string): Promise<BookPage> {
		await this.items.filter({ hasText: title }).getByTestId('title').click();

		return new BookPage(this.root.page());
	}
}
```

A page class opens the page and holds its components.

```ts
export class BooksPage {
	readonly list: BookList;
	readonly error: Locator;
	private readonly search: Locator;

	constructor(private readonly page: Page) {
		const root = page.locator('tr-books-page');
		this.list = new BookList(root.locator('tr-book-list'));
		this.error = root.getByTestId('error');
		this.search = root.getByTestId('search');
	}

	async open(): Promise<void> {
		await this.page.goto('/books');
	}

	async searchFor(text: string): Promise<void> {
		await this.search.fill(text);
	}
}
```

- **Name methods after what the visitor does:** `searchFor('river')`, not `fillInput('river')`.
- **Return where the action leads.** `openBook()` returns the `BookPage`, so a test can't use that page before it's open.
- **Keep assertions in the tests.** Classes offer locators and actions.

## Finding elements

1. The Angular selector for a component: `tr-book-list`.
2. `data-testid` for what's inside it. The name is short, because it's only looked up inside its component: `title`.
3. The role, when there is no test id, or when the test is about accessibility: keyboard use, names and labels.

Don't use CSS classes, ids, the position in the HTML or the text of the interface. They change for reasons that have nothing to do with the test. Text that comes from the test's own data, such as a book's title, is fine.

```ts
// Avoid
page.locator('.tr-p-4 > div:nth-child(2) button');
page.getByText('Add to favorites');

// Prefer
root.getByTestId('favorite');
```

## Writing the test

```ts
test.describe('Book list', () => {
	test('shows only the books that match the search', async ({ page }) => {
		await serveBooks(page);
		const booksPage = new BooksPage(page);
		await booksPage.open();

		await booksPage.searchFor('river');

		await expect(booksPage.list.items).toHaveCount(1);
		await expect(booksPage.list.items).toContainText('Rivers');
	});
});
```

- **Arrange, act, assert**, separated by an empty line.
- **The name is a sentence** together with `describe`, without "should": "Book list shows only the books that match the search".
- **Each test stands alone.** It opens its own page and doesn't rely on another test.

### The same start for most tests

Make the opened page a fixture, and the tests begin where they differ.

```ts
const test = base.extend<{ booksPage: BooksPage }>({
	booksPage: async ({ page }, use) => {
		await serveBooks(page);
		const booksPage = new BooksPage(page);
		await booksPage.open();

		await use(booksPage);
	},
});

test('opens a book', async ({ booksPage }) => {
	const bookPage = await booksPage.list.openBook('Rivers');

	await expect(bookPage.title).toHaveText('Book 1');
});
```

`base` is Playwright's own `test`: `import { expect, test as base } from '@playwright/test'`.

### Waiting

Assert on a locator, and Playwright retries until it's true. Reading a value first and comparing it afterwards checks only once, and fails at random.

```ts
// Avoid
await page.waitForTimeout(500);
await page.waitForLoadState('networkidle');
expect(await booksPage.list.items.count()).toBe(1);

// Prefer
await expect(booksPage.list.items).toHaveCount(1);
```

### Data

Tests use fixed data, and never reach TED, Claude or AWS. Expected values come from that data.

```ts
const BOOKS = [
	{ id: '1', title: 'Rivers', rating: 4, dueOn: '2026-03-04' },
	{ id: '2', title: 'Roads', rating: 3, dueOn: null },
];

export async function serveBooks(page: Page, books = BOOKS): Promise<void> {
	await page.route('**/api/books', (route) => route.fulfill({ json: books }));
}
```

### Errors

```ts
test('shows an error when the books cannot be loaded', async ({ page }) => {
	await page.route('**/api/books', (route) => route.fulfill({ status: 500 }));
	const booksPage = new BooksPage(page);

	await booksPage.open();

	await expect(booksPage.error).toBeVisible();
});
```

### Dates

Fix the browser's clock before opening the page when the result depends on today.

```ts
test('shows how many days are left', async ({ page }) => {
	await page.clock.setFixedTime(new Date('2026-03-01T00:00:00Z'));
	await serveBooks(page);
	const booksPage = new BooksPage(page);

	await booksPage.open();

	await expect(booksPage.list.items.first()).toContainText('3 days left');
});
```

### Keyboard

Here the role is the right locator: the test also proves that the link has a name.

```ts
test('opens a book with the keyboard', async ({ page, booksPage }) => {
	const link = booksPage.list.items.getByRole('link', { name: 'Rivers' });

	await link.focus();
	await page.keyboard.press('Enter');

	await expect(page).toHaveURL('/books/1');
});
```

## When a test fails

- `npx playwright test --ui`, run in `apps/web-e2e`, shows each step with the page next to it.
- In CI, the failed run has a `playwright` artifact with the report and the trace.
- A test that fails only sometimes is a bug, in the test or in the app. Fix it or delete it. Don't add retries to hide it.
