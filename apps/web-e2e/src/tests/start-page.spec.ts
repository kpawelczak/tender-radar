import { expect, test } from '@playwright/test';
import { StartPage } from '../pages/start.page';

test.describe('Start page', () => {
	test('shows the name of the app, with the styles loaded', async ({ page }) => {
		const startPage = new StartPage(page);

		await startPage.open();

		await expect(startPage.title).toHaveText('Tender Radar');
		await expect(startPage.content).toHaveCSS('padding', '24px');
	});
});
