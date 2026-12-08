import AxeBuilder from '@axe-core/playwright';
import { expect, test as base } from '@playwright/test';
import {
	CLOSED,
	failToServeTenders,
	FLOOD_PROTECTION,
	NOT_SCORED,
	NOT_SCORED_WITHOUT_DEADLINE,
	SCHOOL_PARK,
	serveTenders,
	STORM_DRAINS,
} from '../fixtures/tenders';
import { Language } from '../pages/language';
import { TenderListPage } from '../pages/tender-list.page';

const test = base.extend<{ listPage: TenderListPage }>({
	listPage: async ({ page }, use) => {
		await serveTenders(page);
		const listPage = new TenderListPage(page);
		await listPage.open();

		await use(listPage);
	},
});

test.describe('Tender list', () => {
	test('shows the open tenders, the best score first and those without one last', async ({
		listPage,
	}) => {
		await expect(listPage.titles).toHaveText([
			FLOOD_PROTECTION.title,
			STORM_DRAINS.title,
			SCHOOL_PARK.title,
			NOT_SCORED.title,
			NOT_SCORED_WITHOUT_DEADLINE.title,
		]);
		await expect(listPage.status).toHaveText('5 przetargów');
	});

	test('says when the tenders were last updated, in Polish time', async ({ listPage }) => {
		await expect(listPage.updated).toHaveText('Aktualizacja: 8 gru 2026, 06:00');
	});

	test('shows why a tender is worth opening, and until when', async ({ listPage }) => {
		const card = listPage.card(STORM_DRAINS.title);

		await expect(card.score).toContainText('55');
		await expect(card.score).toContainText('Może pasować');
		await expect(card.reason).toHaveText(
			'Deszczówka i retencja w regionie, ale w trybie zaprojektuj i wybuduj.',
		);
		await expect(card.origin).toHaveText('Katowickie Inwestycje S.A. i jeszcze 2, Katowice');
		await expect(card.deadline).toContainText('Zostało 9 dni');
		await expect(card.deadline).toContainText('17 gru 2026');
	});

	test('says when a tender has no score yet', async ({ listPage }) => {
		const card = listPage.card(NOT_SCORED.title);

		await expect(card.score).toHaveText('Jeszcze bez oceny');
		await expect(card.reason).toBeHidden();
		await expect(card.deadline).toContainText('Kończy się dziś');
		await expect(card.deadline).toContainText('11:00');
	});

	test('shows the province when the town is missing', async ({ listPage }) => {
		const card = listPage.card(SCHOOL_PARK.title);

		await expect(card.origin).toHaveText('Gmina Starachowice, woj. świętokrzyskie');
	});

	test('finds a tender by words typed without Polish accents', async ({ listPage }) => {
		await listPage.filters.searchFor('zrodlo lodz');

		await expect(listPage.titles).toHaveText([NOT_SCORED.title]);
	});

	test('hides lower scores and tenders without one when a minimum is set', async ({ listPage }) => {
		await listPage.filters.requireScore(55);

		await expect(listPage.titles).toHaveText([FLOOD_PROTECTION.title, STORM_DRAINS.title]);
	});

	test('shows only the tenders with the chosen mark', async ({ page, listPage }) => {
		await listPage.card(STORM_DRAINS.title).marks.toggleInteresting();
		await listPage.card(SCHOOL_PARK.title).marks.toggleNotInteresting();

		await listPage.filters.showMarked('interesting');
		await expect(listPage.titles).toHaveText([STORM_DRAINS.title]);
		await listPage.filters.showMarked('notInteresting');

		await expect(listPage.titles).toHaveText([SCHOOL_PARK.title]);
		await expect(page).toHaveURL('/?mark=notInteresting');
	});

	test('shows closed tenders on request', async ({ listPage }) => {
		await listPage.filters.includeClosed();

		await expect(listPage.titles).toHaveCount(6);
		await expect(listPage.card(CLOSED.title).deadline).toContainText('Zakończony');
	});

	test('puts the nearest deadline first, and closed tenders last', async ({ listPage }) => {
		await listPage.filters.includeClosed();
		await listPage.filters.sortBy('deadline');

		await expect(listPage.titles).toHaveText([
			NOT_SCORED.title,
			STORM_DRAINS.title,
			SCHOOL_PARK.title,
			FLOOD_PROTECTION.title,
			NOT_SCORED_WITHOUT_DEADLINE.title,
			CLOSED.title,
		]);
	});

	test('keeps the filters after a reload', async ({ page, listPage }) => {
		await listPage.filters.searchFor('wody polskie');
		await listPage.filters.requireScore(40);
		await listPage.filters.sortBy('published');
		await listPage.filters.includeClosed();
		await expect(page).toHaveURL('/?q=wody%20polskie&minScore=40&sort=published&closed=true');

		await page.reload();

		await expect(listPage.titles).toHaveText([FLOOD_PROTECTION.title, CLOSED.title]);
		await expect(listPage.filters.search).toHaveValue('wody polskie');
		await expect(listPage.filters.minScore).toHaveValue('40');
		await expect(listPage.filters.sort).toHaveValue('published');
		await expect(listPage.filters.openOnly).not.toBeChecked();
	});

	test('goes back past everything typed in the search at once', async ({ page, listPage }) => {
		await listPage.filters.sortBy('deadline');
		await expect(page).toHaveURL('/?sort=deadline');
		await listPage.filters.typeInSearch('olza');
		await expect(page).toHaveURL('/?q=olza&sort=deadline');

		await page.goBack();

		await expect(page).toHaveURL('/');
		await expect(listPage.filters.search).toHaveValue('');
		await expect(listPage.filters.sort).toHaveValue('score');
	});

	test('offers to clear the filters when nothing matches', async ({ listPage }) => {
		await listPage.filters.searchFor('lotnisko');
		await expect(listPage.status).toHaveText('Żaden przetarg nie spełnia tych warunków.');

		await listPage.clearFilters();

		await expect(listPage.titles).toHaveCount(5);
	});

	test('can be filtered with the keyboard, which then moves on to the first tender', async ({
		page,
		listPage,
	}) => {
		await listPage.filters.search.focus();
		await page.keyboard.type('wod');
		await page.keyboard.press('Tab');
		await page.keyboard.press('ArrowRight');
		await page.keyboard.press('Tab');
		await page.keyboard.press('Tab');
		await page.keyboard.press('Tab');
		await page.keyboard.press('Space');
		await expect(listPage.titles).toHaveText([
			FLOOD_PROTECTION.title,
			CLOSED.title,
			STORM_DRAINS.title,
		]);
		await page.keyboard.press('Tab');

		await expect(listPage.card(FLOOD_PROTECTION.title).title).toBeFocused();
	});

	test('shows an error when the tenders cannot be loaded, and loads them on request', async ({
		page,
	}) => {
		await failToServeTenders(page);
		const listPage = new TenderListPage(page);
		await listPage.open();
		await expect(listPage.error).toBeVisible();
		await serveTenders(page);

		await listPage.tryAgain();

		await expect(listPage.titles).toHaveCount(5);
		await expect(listPage.error).toBeHidden();
	});

	for (const language of Object.values(Language)) {
		for (const colorScheme of ['dark', 'light'] as const) {
			test(`has no accessibility issues in ${language} in the ${colorScheme} theme`, async ({
				page,
			}) => {
				await page.emulateMedia({ colorScheme });
				await serveTenders(page);
				const listPage = new TenderListPage(page);
				await listPage.open(language);
				await listPage.filters.includeClosed();
				await expect(listPage.titles).toHaveCount(6);
				await listPage.card(STORM_DRAINS.title).marks.toggleInteresting();
				await listPage.card(SCHOOL_PARK.title).marks.toggleNotInteresting();

				const { violations } = await new AxeBuilder({ page }).analyze();

				expect(violations).toEqual([]);
			});
		}
	}
});
