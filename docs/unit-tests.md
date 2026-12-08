# Unit tests

How to write a unit test here. What is tested where is in [architecture.md](architecture.md#testing), and the browser tests have [their own guide](playwright-tests.md).

Tests run in Vitest. A test sits next to the file it tests: `book-list.vm.ts` and `book-list.vm.spec.ts`.

The examples are about an imaginary list of books. They show the pattern, not code in this repo.

## What to test

| File | Test |
|---|---|
| `.vm.ts`, helpers | The most tests, because the decisions are here: filtering, sorting, labels, dates. Include the limits and missing values |
| `.repository.ts` | What is restored, what is saved, and what happens when the saved value is broken |
| `.component.ts` | What the user sees for an input, and what comes out when they click or type |
| `-page.component.ts` | That the parts are connected: data, loading and error states |
| `.infra.ts`, backend clients | The request that is sent, and how each kind of response is handled |

Don't test:
- private fields and methods. Test what they do through the public ones;
- styles, layout or the exact HTML;
- several real dependencies together;
- what Angular or a library already guarantees.

A test that only checks that something "is created" is worth keeping only while the file has no other test.

## Rules

### Arrange, act, assert

Three parts, separated by an empty line. No `// Arrange` comments: the empty lines are enough.

```ts
describe('filterBooks', () => {
	it('keeps a book with exactly the minimum rating', () => {
		const books = [book({ rating: 3 }), book({ rating: 4 })];

		const result = filterBooks(books, { minRating: 4 });

		expect(result).toEqual([book({ rating: 4 })]);
	});
});
```

### One test, one story

A test can be read on its own, without scrolling up. Repeat a line rather than hide it: whatever the result depends on is in the test itself.

```ts
// Avoid: why 1? The answer is somewhere above
beforeEach(() => {
	books = [book({ rating: 3 }), book({ rating: 4 })];
	result = filterBooks(books, { minRating: 4 });
});

it('filters', () => {
	expect(result.length).toBe(1);
});
```

`beforeEach` is only for setup that no test is about, such as `localStorage.clear()`.

### Names

`describe` and `it` read as one sentence. Start with the verb, without "should". Name the behaviour, not the method that is called: method names change, and the test's name doesn't follow.

| Avoid | Prefer |
|---|---|
| `it('should work')` | `it('keeps a book with exactly the minimum rating')` |
| `it('calls repository.add()')` | `it('remembers the favorite for the next visit')` |
| `it('test error')` | `it('shows an error when the books cannot be loaded')` |

Use at most two levels of `describe`. Group by situation: `describe('when the book is overdue', …)`.

### Test what the user does

Click the button instead of calling the method behind it. The test then also covers the template, and survives a rename.

```ts
// Avoid
component.addToFavorites();

// Prefer
find(fixture.nativeElement, 'favorite').click();
```

### Test both sides

A test that something does **not** happen also passes when the code is broken. Pair it with a test that it does happen. The [page example](#a-page) below does this for an error message.

### Find elements by test id

Use `data-testid`, not CSS classes or the position in the HTML. The Playwright tests use the same ones. The name is short and only has to be unique inside its component: `title`, not `book-card-title`.

Small helpers keep this readable. They are for mechanical steps only: assertions, and whatever the test is about, stay in the test.

```ts
function query<T extends HTMLElement>(root: HTMLElement, testId: string): T | null {
	return root.querySelector<T>(`[data-testid="${testId}"]`);
}

function find<T extends HTMLElement>(root: HTMLElement, testId: string): T {
	const element = query<T>(root, testId);
	if (!element) throw new Error(`No element with the test id "${testId}"`);
	return element;
}

function type(field: HTMLInputElement, text: string): void {
	field.value = text;
	field.dispatchEvent(new Event('input'));
}
```

## Fakes and data

**Data** is defined in the spec. A small function with defaults keeps the test about what matters:

```ts
function book(changes: Partial<Book> = {}): Book {
	return { id: '1', title: 'Rivers', rating: 3, dueOn: null, ...changes };
}
```

**Fakes** replace everything that leaves the code under test: HTTP, storage, Claude, the clock. Use the simplest thing that works: an object, a small class or `vi.fn()`. Type it against the real thing, so it fails to compile when the real one changes:

```ts
const infra: Pick<BooksInfra, 'list'> = { list: () => of([book()]) };
```

**Shared fakes:** when a second spec needs the same one, move it to a `testing/` folder in the library that owns the real thing. Give that folder its own import path, so fakes never reach the app through `index.ts`. Look there before writing a new one.

**Dates** are fixed. A test that uses today's date fails one day. Pass the date in where you can, as in the next example.

**Constants** are imported, not repeated. Repeat a value only when it must not change, and say so in a comment, as in the [repository example](#a-repository).

## Examples

### A function with many cases

Use `it.each` when only the values differ. Include the limits and the missing value.

```ts
describe('dueLabel', () => {
	const today = new Date('2026-03-01T00:00:00Z');

	it.each([
		{ dueOn: '2026-03-04', label: '3 days left' },
		{ dueOn: '2026-03-01', label: '0 days left' },
		{ dueOn: '2026-02-27', label: 'Overdue' },
		{ dueOn: null, label: 'No due date' },
	])('shows "$label" for $dueOn', ({ dueOn, label }) => {
		expect(dueLabel(dueOn, today)).toBe(label);
	});
});
```

### A component

Set inputs with `setInput`, never by assigning the field. After a change, wait with `await fixture.whenStable()`.

```ts
describe('BookCardComponent', () => {
	it('reports the book when the favorite button is clicked', async () => {
		const onFavorited = vi.fn();
		const fixture = TestBed.createComponent(BookCardComponent);
		fixture.componentRef.setInput('book', book({ id: '42' }));
		fixture.componentInstance.favorited.subscribe(onFavorited);
		await fixture.whenStable();

		find(fixture.nativeElement, 'favorite').click();

		expect(onFavorited).toHaveBeenCalledWith('42');
	});

	it('shows the new title when the book changes', async () => {
		const fixture = TestBed.createComponent(BookCardComponent);
		fixture.componentRef.setInput('book', book({ title: 'Rivers' }));
		await fixture.whenStable();

		fixture.componentRef.setInput('book', book({ title: 'Roads' }));
		await fixture.whenStable();

		expect(find(fixture.nativeElement, 'title').textContent).toBe('Roads');
	});
});
```

### A form

Fill in the fields and submit the form through the template, then check the message the user gets. Testing only the validation function misses half of it.

```ts
describe('BookFormComponent', () => {
	it('asks for a title when the form is saved without one', async () => {
		const fixture = TestBed.createComponent(BookFormComponent);
		await fixture.whenStable();

		find(fixture.nativeElement, 'save').click();
		await fixture.whenStable();

		expect(find(fixture.nativeElement, 'error').textContent).toBe('Enter a title');
	});

	it('saves the title when there is one', async () => {
		const onSaved = vi.fn();
		const fixture = TestBed.createComponent(BookFormComponent);
		fixture.componentInstance.saved.subscribe(onSaved);
		await fixture.whenStable();

		type(find<HTMLInputElement>(fixture.nativeElement, 'name'), 'Rivers');
		find(fixture.nativeElement, 'save').click();

		expect(onSaved).toHaveBeenCalledWith('Rivers');
	});
});
```

### A directive

Test it through a small component that uses it, the way a real template would.

```ts
describe('DigitsOnlyDirective', () => {
	@Component({
		imports: [DigitsOnlyDirective],
		template: `<input trDigitsOnly data-testid="pages" />`,
	})
	class HostComponent {}

	it('removes everything but digits while typing', async () => {
		const fixture = TestBed.createComponent(HostComponent);
		await fixture.whenStable();
		const field = find<HTMLInputElement>(fixture.nativeElement, 'pages');

		type(field, '1a2b');

		expect(field.value).toBe('12');
	});
});
```

### A page

Replace the infra service, and test the good and the bad response.

```ts
describe('BooksPageComponent', () => {
	it('shows an error when the books cannot be loaded', async () => {
		const infra: Pick<BooksInfra, 'list'> = {
			list: () => throwError(() => new Error('offline')),
		};
		TestBed.configureTestingModule({ providers: [{ provide: BooksInfra, useValue: infra }] });

		const fixture = TestBed.createComponent(BooksPageComponent);
		await fixture.whenStable();

		expect(query(fixture.nativeElement, 'error')).not.toBeNull();
	});

	it('shows no error when the books are loaded', async () => {
		const infra: Pick<BooksInfra, 'list'> = { list: () => of([book()]) };
		TestBed.configureTestingModule({ providers: [{ provide: BooksInfra, useValue: infra }] });

		const fixture = TestBed.createComponent(BooksPageComponent);
		await fixture.whenStable();

		expect(query(fixture.nativeElement, 'error')).toBeNull();
	});
});
```

### A repository

```ts
describe('FavoritesRepository', () => {
	beforeEach(() => localStorage.clear());

	it('restores the favorites from the last visit', () => {
		// Visitors already have this key, so a rename must fail here.
		localStorage.setItem('favorites', '["42"]');

		const repository = TestBed.inject(FavoritesRepository);

		expect(repository.ids()).toEqual(['42']);
	});

	it('starts empty when the saved value is broken', () => {
		localStorage.setItem('favorites', '{oops');

		const repository = TestBed.inject(FavoritesRepository);

		expect(repository.ids()).toEqual([]);
	});
});
```

### An infra service

```ts
describe('BooksInfra', () => {
	it('gets the books from the API', () => {
		TestBed.configureTestingModule({
			providers: [provideHttpClient(), provideHttpClientTesting()],
		});
		const onBooks = vi.fn();

		TestBed.inject(BooksInfra).list().subscribe(onBooks);
		TestBed.inject(HttpTestingController).expectOne('/api/books').flush([book()]);

		expect(onBooks).toHaveBeenCalledWith([book()]);
	});
});
```

### Backend code

It is handed its clients, so a test passes in a fake one. No network, no AWS.

```ts
describe('loadBooks', () => {
	it('tries again when the first request fails', async () => {
		const request = vi
			.fn<() => Promise<Book[]>>()
			.mockRejectedValueOnce(new Error('timeout'))
			.mockResolvedValueOnce([book()]);

		const books = await loadBooks(request);

		expect(books).toEqual([book()]);
		expect(request).toHaveBeenCalledTimes(2);
	});
});
```

## Coverage

Coverage shows what you forgot, not whether the tests are good. Look at it after covering the cases that matter. Code is excluded from it only with a comment that says why.
