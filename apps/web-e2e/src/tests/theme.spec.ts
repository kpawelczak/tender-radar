import { expect, test } from '@playwright/test';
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
		await page.route('**/*.js', (route) => route.abort());

		await page.reload();

		await expect(listPage.status).toHaveText('Wczytywanie przetargów…');
		await expect(listPage.background).toHaveCSS('background-color', LIGHT_PAGE);
		await expect(listPage.header.themeSwitch).toHaveAccessibleName('Włącz ciemny motyw');
	});
});
