import { expect, test } from '@playwright/test';
import { serveTenders } from '../fixtures/tenders';
import { TenderListPage } from '../pages/tender-list.page';

const DARK_PAGE = 'rgb(27, 31, 35)';
const LIGHT_PAGE = 'rgb(244, 244, 248)';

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
		await listPage.header.switchTheme();
		await expect(listPage.background).toHaveCSS('background-color', LIGHT_PAGE);
		await page.route('**/*.js', (route) => route.abort());

		await page.reload();

		await expect(listPage.app).toBeEmpty();
		await expect(listPage.background).toHaveCSS('background-color', LIGHT_PAGE);
	});
});
