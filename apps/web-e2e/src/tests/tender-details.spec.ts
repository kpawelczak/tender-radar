import AxeBuilder from '@axe-core/playwright';
import { expect, test as base } from '@playwright/test';
import {
	failToServeTenders,
	FLOOD_PROTECTION,
	NOT_SCORED,
	SCHOOL_PARK,
	serveTenders,
	STORM_DRAINS,
} from '../fixtures/tenders';
import { Language } from '../pages/language';
import { TenderDetailsPage } from '../pages/tender-details.page';
import { TenderListPage } from '../pages/tender-list.page';

const test = base.extend<{ detailsPage: TenderDetailsPage }>({
	detailsPage: async ({ page }, use) => {
		await serveTenders(page);
		const detailsPage = new TenderDetailsPage(page);
		await detailsPage.open(STORM_DRAINS.id);

		await use(detailsPage);
	},
});

test.describe('Tender details', () => {
	test('show why the tender got its score, what it asks for and until when', async ({
		page,
		detailsPage,
	}) => {
		await expect(detailsPage.title).toHaveText(STORM_DRAINS.title);
		await expect(detailsPage.origin).toHaveText(
			'Katowickie Inwestycje S.A., Miasto Katowice, Katowickie Wodociągi S.A., Katowice',
		);
		await expect(detailsPage.score).toContainText('55 na 100');
		await expect(detailsPage.score).toContainText('Może pasować');
		await expect(detailsPage.reason).toHaveText(
			'Deszczówka i retencja w regionie, ale w trybie zaprojektuj i wybuduj.',
		);
		await expect(detailsPage.requirements).toHaveText(['Uzyskać pozwolenia']);
		await expect(detailsPage.deadline).toContainText('Zostało 9 dni');
		await expect(detailsPage.deadline).toContainText('17 gru 2026');
		await expect(detailsPage.facts).toContainText('17 lis 2026');
		await expect(detailsPage.facts).toContainText('claude-sonnet-5-5, wersja promptu 1');
		await expect(detailsPage.notice).toHaveAttribute('href', STORM_DRAINS.link);
		await expect(page).toHaveTitle(`${STORM_DRAINS.title} - Tender Radar`);
	});

	test('open directly in English, with the notice as it was published', async ({ page }) => {
		await serveTenders(page);
		const detailsPage = new TenderDetailsPage(page);

		await detailsPage.open(STORM_DRAINS.id, Language.ENGLISH);

		await expect(detailsPage.title).toHaveText(STORM_DRAINS.title);
		await expect(detailsPage.score).toContainText('55 of 100');
		await expect(detailsPage.score).toContainText('Possible fit');
		await expect(detailsPage.reason).toHaveText('The reason in English');
		await expect(detailsPage.requirements).toHaveText(['Obtain the permits']);
		await expect(detailsPage.deadline).toContainText('9 days left');
		await expect(detailsPage.deadline).toContainText('17 Dec 2026');
	});

	test('say when the tender has no score yet', async ({ page }) => {
		await serveTenders(page);
		const detailsPage = new TenderDetailsPage(page);

		await detailsPage.open(NOT_SCORED.id);

		await expect(detailsPage.score).toHaveText('Jeszcze bez oceny');
		await expect(detailsPage.reason).toBeHidden();
		await expect(detailsPage.requirements).toHaveCount(0);
	});

	test('open from the list, and lead back to the same filters and tender', async ({ page }) => {
		await serveTenders(page);
		const listPage = new TenderListPage(page);
		await listPage.open();
		await listPage.filters.sortBy('published');
		const detailsPage = await listPage.card(SCHOOL_PARK.title).open();
		await expect(detailsPage.title).toHaveText(SCHOOL_PARK.title);

		await detailsPage.goToList();

		await expect(page).toHaveURL('/?sort=published');
		await expect(listPage.card(SCHOOL_PARK.title).title).toBeFocused();
		await expect(listPage.card(SCHOOL_PARK.title).title).toBeInViewport();
	});

	test("lead back to the same tender with the browser's button too", async ({ page }) => {
		await serveTenders(page);
		const listPage = new TenderListPage(page);
		await listPage.open();
		const detailsPage = await listPage.card(SCHOOL_PARK.title).open();
		await expect(detailsPage.title).toBeInViewport();

		await page.goBack();

		await expect(listPage.card(SCHOOL_PARK.title).title).toBeFocused();
		await expect(listPage.card(SCHOOL_PARK.title).title).toBeInViewport();
	});

	test('keep a mark after a reload, and show it in the list', async ({ page, detailsPage }) => {
		await detailsPage.marks.toggleInteresting();

		await page.reload();

		await expect(detailsPage.marks.interesting).toHaveAttribute('aria-pressed', 'true');
		await expect(detailsPage.marks.notInteresting).toHaveAttribute('aria-pressed', 'false');
		await detailsPage.goToList();
		const { marks } = new TenderListPage(page).card(STORM_DRAINS.title);
		await expect(marks.interesting).toHaveAttribute('aria-pressed', 'true');
	});

	test('replace a mark with the other one, and remove it on a second click', async ({
		detailsPage,
	}) => {
		const { marks } = detailsPage;
		await marks.toggleInteresting();

		await marks.toggleNotInteresting();
		await expect(marks.interesting).toHaveAttribute('aria-pressed', 'false');
		await expect(marks.notInteresting).toHaveAttribute('aria-pressed', 'true');
		await marks.toggleNotInteresting();

		await expect(marks.notInteresting).toHaveAttribute('aria-pressed', 'false');
	});

	test('highlight the chosen mark', async ({ page }) => {
		await page.emulateMedia({ colorScheme: 'dark' });
		await serveTenders(page);
		const detailsPage = new TenderDetailsPage(page);
		await detailsPage.open(STORM_DRAINS.id);

		await detailsPage.marks.toggleInteresting();

		await expect(detailsPage.marks.interesting).toHaveCSS('background-color', 'rgb(61, 53, 36)');
		await expect(detailsPage.marks.notInteresting).toHaveCSS(
			'background-color',
			'rgba(0, 0, 0, 0)',
		);
	});

	test('can be marked with the keyboard', async ({ page, detailsPage }) => {
		const button = page.getByRole('button', { name: 'Ciekawe', exact: true });

		await button.focus();
		await page.keyboard.press('Space');

		await expect(detailsPage.marks.interesting).toHaveAttribute('aria-pressed', 'true');
	});

	test('say when there is no tender at the address', async ({ page }) => {
		await serveTenders(page);
		const detailsPage = new TenderDetailsPage(page);

		await detailsPage.open('unknown');

		await expect(detailsPage.missing).toBeVisible();
		await expect(detailsPage.error).toBeHidden();
	});

	test('show an error when the tender cannot be loaded, and load it on request', async ({
		page,
	}) => {
		await failToServeTenders(page);
		const detailsPage = new TenderDetailsPage(page);
		await detailsPage.open(FLOOD_PROTECTION.id);
		await expect(detailsPage.error).toBeVisible();
		await serveTenders(page);

		await detailsPage.tryAgain();

		await expect(detailsPage.title).toHaveText(FLOOD_PROTECTION.title);
		await expect(detailsPage.error).toBeHidden();
	});

	for (const language of Object.values(Language)) {
		for (const colorScheme of ['dark', 'light'] as const) {
			test(`have no accessibility issues in ${language} in the ${colorScheme} theme`, async ({
				page,
			}) => {
				await page.emulateMedia({ colorScheme });
				await serveTenders(page);
				const detailsPage = new TenderDetailsPage(page);
				await detailsPage.open(STORM_DRAINS.id, language);
				await detailsPage.marks.toggleInteresting();

				const { violations } = await new AxeBuilder({ page }).analyze();

				expect(violations).toEqual([]);
			});
		}
	}
});
