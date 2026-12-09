import { expect, test } from '@playwright/test';
import {
	blockScripts,
	collectErrors,
	holdScripts,
	RENDERED,
	tagRendered,
} from '../fixtures/app-start';
import { FLOOD_PROTECTION, serveTenders, STORM_DRAINS } from '../fixtures/tenders';
import { DARK_PAGE, LIGHT_PAGE } from '../fixtures/themes';
import { TenderDetailsPage } from '../pages/tender-details.page';
import { TenderListPage } from '../pages/tender-list.page';

test.describe('Pre-rendered page', () => {
	for (const { colorScheme, switchLabel } of [
		{ colorScheme: 'dark', switchLabel: 'Włącz jasny motyw' },
		{ colorScheme: 'light', switchLabel: 'Włącz ciemny motyw' },
	] as const) {
		test(`of the list shows the filters and the loading state without scripts in the ${colorScheme} theme`, async ({
			page,
		}) => {
			await page.emulateMedia({ colorScheme });
			await blockScripts(page);
			const listPage = new TenderListPage(page);

			await listPage.open();

			await expect(listPage.header.themeSwitch).toBeVisible();
			await expect(listPage.header.themeSwitch).toHaveAccessibleName(switchLabel);
			await expect(listPage.filters.search).toBeVisible();
			await expect(listPage.filters.minScore).toBeVisible();
			await expect(listPage.filters.mark).toBeVisible();
			await expect(listPage.filters.sort).toBeVisible();
			await expect(listPage.filters.openOnly).toBeVisible();
			await expect(listPage.status).toHaveText('Wczytywanie przetargów…');
		});

		test(`of a tender shows the empty details, not the list, without scripts in the ${colorScheme} theme`, async ({
			page,
		}) => {
			await page.emulateMedia({ colorScheme });
			await blockScripts(page);
			const detailsPage = new TenderDetailsPage(page);

			await detailsPage.open(STORM_DRAINS.id);

			await expect(detailsPage.header.themeSwitch).toBeVisible();
			await expect(detailsPage.header.themeSwitch).toHaveAccessibleName(switchLabel);
			await expect(detailsPage.back).toBeVisible();
			await expect(detailsPage.status).toHaveText('Wczytywanie przetargu…');
			await expect(detailsPage.title).toBeHidden();
			await expect(new TenderListPage(page).filters.search).toBeHidden();
		});
	}

	test('lets the visitor use the filters only after the app starts', async ({ page }) => {
		await serveTenders(page);
		const startApp = await holdScripts(page);
		const listPage = new TenderListPage(page);
		await listPage.openWithoutWaiting();

		await listPage.filters.typeInSearch('katowice');
		await expect(listPage.filters.search).toHaveValue('');
		startApp();
		await expect(listPage.titles).toHaveCount(5);
		await listPage.filters.typeInSearch('katowice');

		await expect(listPage.filters.search).toHaveValue('katowice');
		await expect(listPage.titles).toHaveText([STORM_DRAINS.title]);
	});

	test('applies an early click on the theme switch once the app starts', async ({ page }) => {
		await page.emulateMedia({ colorScheme: 'dark' });
		await serveTenders(page);
		const startApp = await holdScripts(page);
		const listPage = new TenderListPage(page);
		await listPage.openWithoutWaiting();
		await listPage.header.switchTheme();
		await expect(listPage.background).toHaveCSS('background-color', DARK_PAGE);

		startApp();

		await expect(listPage.background).toHaveCSS('background-color', LIGHT_PAGE);
		await expect(listPage.header.themeSwitch).toHaveAccessibleName('Włącz ciemny motyw');
	});

	test('of the list stays in place when the app starts, without errors', async ({ page }) => {
		const errors = collectErrors(page);
		await serveTenders(page);
		const startApp = await holdScripts(page);
		const listPage = new TenderListPage(page);
		const { header, filters, status } = listPage;
		await listPage.openWithoutWaiting();
		await tagRendered(header.themeSwitch, filters.search, filters.sort, status);

		startApp();

		await expect(listPage.titles).toHaveCount(5);
		await expect(header.themeSwitch).toHaveAttribute(RENDERED);
		await expect(filters.search).toHaveAttribute(RENDERED);
		await expect(filters.sort).toHaveAttribute(RENDERED);
		await expect(status).toHaveAttribute(RENDERED);
		expect(errors).toEqual([]);
	});

	test('of the list takes over the filters in the URL and the saved marks', async ({ page }) => {
		const errors = collectErrors(page);
		await serveTenders(page);
		const listPage = new TenderListPage(page);
		const { header, filters, status } = listPage;
		await listPage.open();
		await listPage.card(STORM_DRAINS.title).marks.toggleInteresting();
		await listPage.card(FLOOD_PROTECTION.title).marks.toggleNotInteresting();
		const startApp = await holdScripts(page);
		await listPage.openWithoutWaiting(
			'?q=wod&minScore=40&mark=interesting&sort=deadline&closed=true',
		);
		await tagRendered(header.themeSwitch, filters.search, filters.sort, status);

		startApp();

		await expect(listPage.titles).toHaveText([STORM_DRAINS.title]);
		await expect(filters.search).toHaveValue('wod');
		await expect(filters.minScore).toHaveValue('40');
		await expect(filters.mark).toHaveValue('interesting');
		await expect(filters.sort).toHaveValue('deadline');
		await expect(filters.openOnly).not.toBeChecked();
		await expect(header.themeSwitch).toHaveAttribute(RENDERED);
		await expect(filters.search).toHaveAttribute(RENDERED);
		await expect(filters.sort).toHaveAttribute(RENDERED);
		await expect(status).toHaveAttribute(RENDERED);
		expect(errors).toEqual([]);
	});

	test('of a tender stays in place when the app starts, without errors', async ({ page }) => {
		const errors = collectErrors(page);
		await serveTenders(page);
		const startApp = await holdScripts(page);
		const detailsPage = new TenderDetailsPage(page);
		const { header, back, status } = detailsPage;
		await detailsPage.openWithoutWaiting(STORM_DRAINS.id);
		await tagRendered(header.themeSwitch, back, status);

		startApp();

		await expect(detailsPage.title).toHaveText(STORM_DRAINS.title);
		await expect(header.themeSwitch).toHaveAttribute(RENDERED);
		await expect(back).toHaveAttribute(RENDERED);
		await expect(status).toHaveAttribute(RENDERED);
		expect(errors).toEqual([]);
	});

	test('of a tender takes over the filters in the URL and the saved mark', async ({ page }) => {
		const errors = collectErrors(page);
		await serveTenders(page);
		const detailsPage = new TenderDetailsPage(page);
		const { header, back, status } = detailsPage;
		await detailsPage.open(STORM_DRAINS.id);
		await detailsPage.marks.toggleInteresting();
		const startApp = await holdScripts(page);
		await detailsPage.openWithoutWaiting(STORM_DRAINS.id, '?minScore=40&sort=deadline');
		await tagRendered(header.themeSwitch, back, status);

		startApp();

		await expect(detailsPage.marks.interesting).toHaveAttribute('aria-pressed', 'true');
		await expect(back).toHaveAttribute('href', '/?minScore=40&sort=deadline');
		await expect(header.themeSwitch).toHaveAttribute(RENDERED);
		await expect(back).toHaveAttribute(RENDERED);
		await expect(status).toHaveAttribute(RENDERED);
		expect(errors).toEqual([]);
	});
});
