import { expect, test } from '@playwright/test';
import { blockScripts } from '../fixtures/app-start';
import { serveTenders } from '../fixtures/tenders';
import { DARK_PAGE, LIGHT_PAGE } from '../fixtures/themes';
import { TenderListPage } from '../pages/tender-list.page';

test.describe('Theme', () => {
	for (const { colorScheme, background } of [
		{ colorScheme: 'dark', background: DARK_PAGE },
		{ colorScheme: 'light', background: LIGHT_PAGE },
	] as const) {
		test(`is ${colorScheme} on the first visit from a ${colorScheme} device`, async ({ page }) => {
			await page.emulateMedia({ colorScheme });
			await serveTenders(page);
			const listPage = new TenderListPage(page);

			await listPage.open();

			await expect(listPage.background).toHaveCSS('background-color', background);
		});
	}

	test('stays as chosen after a reload, even before the app starts', async ({ page }) => {
		await page.emulateMedia({ colorScheme: 'dark' });
		await serveTenders(page);
		const listPage = new TenderListPage(page);
		await listPage.open();
		await expect(listPage.header.themeSwitch).toHaveAccessibleName('Włącz jasny motyw');
		await listPage.header.switchTheme();
		await expect(listPage.background).toHaveCSS('background-color', LIGHT_PAGE);
		await blockScripts(page);

		await page.reload();

		await expect(listPage.background).toHaveCSS('background-color', LIGHT_PAGE);
	});
});
