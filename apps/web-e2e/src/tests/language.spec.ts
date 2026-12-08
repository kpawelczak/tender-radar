import { expect, test } from '@playwright/test';
import { FLOOD_PROTECTION, serveTenders, STORM_DRAINS } from '../fixtures/tenders';
import { LIGHT_PAGE } from '../fixtures/themes';
import { Language } from '../pages/language';
import { TenderDetailsPage } from '../pages/tender-details.page';
import { TenderListPage } from '../pages/tender-list.page';

test.use({ locale: 'en-US' });

test.describe('Language', () => {
	test('is Polish at the main address, even in an English browser', async ({ page }) => {
		await serveTenders(page);
		const listPage = new TenderListPage(page);

		await listPage.open();

		await expect(listPage.document).toHaveAttribute('lang', 'pl');
		await expect(listPage.status).toHaveText('5 przetargów');
	});

	test('is Polish at the main address again after a switch to English', async ({ page }) => {
		await serveTenders(page);
		const listPage = new TenderListPage(page);
		await listPage.open();
		await listPage.header.switchLanguage();
		await expect(listPage.document).toHaveAttribute('lang', 'en');

		await listPage.open();

		await expect(listPage.document).toHaveAttribute('lang', 'pl');
		await expect(listPage.status).toHaveText('5 przetargów');
	});

	test('changes in the list without losing the filters or the theme', async ({ page }) => {
		await page.emulateMedia({ colorScheme: 'dark' });
		await serveTenders(page);
		const listPage = new TenderListPage(page);
		await listPage.open();
		await listPage.header.switchTheme();
		await listPage.filters.requireScore(40);
		await listPage.filters.sortBy('deadline');
		await expect(listPage.titles).toHaveText([STORM_DRAINS.title, FLOOD_PROTECTION.title]);

		await listPage.header.switchLanguage();

		await expect(page).toHaveURL('/en/?minScore=40&sort=deadline');
		await expect(listPage.document).toHaveAttribute('lang', 'en');
		await expect(listPage.status).toHaveText('2 tenders');
		await expect(listPage.titles).toHaveText([STORM_DRAINS.title, FLOOD_PROTECTION.title]);
		await expect(listPage.filters.minScore).toHaveValue('40');
		await expect(listPage.filters.sort).toHaveValue('deadline');
		await expect(listPage.background).toHaveCSS('background-color', LIGHT_PAGE);
	});

	test('changes back to Polish with the same filters', async ({ page }) => {
		await serveTenders(page);
		const listPage = new TenderListPage(page);
		await listPage.open(Language.ENGLISH);
		await listPage.filters.searchFor('katowice');
		await expect(listPage.status).toHaveText('1 tender');

		await listPage.header.switchLanguage();

		await expect(page).toHaveURL('/?q=katowice');
		await expect(listPage.status).toHaveText('1 przetarg');
		await expect(listPage.filters.search).toHaveValue('katowice');
	});

	test('changes in the details without leaving the tender', async ({ page }) => {
		await serveTenders(page);
		const detailsPage = new TenderDetailsPage(page);
		await detailsPage.open(STORM_DRAINS.id);
		await expect(detailsPage.requirements).toHaveText(['Uzyskać pozwolenia']);

		await detailsPage.header.switchLanguage();

		await expect(page).toHaveURL(`/en/tenders/${STORM_DRAINS.id}`);
		await expect(detailsPage.title).toHaveText(STORM_DRAINS.title);
		await expect(detailsPage.requirements).toHaveText(['Obtain the permits']);
	});
});
