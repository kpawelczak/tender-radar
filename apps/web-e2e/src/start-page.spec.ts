import { expect, test } from '@playwright/test';

test('opens the start page with its styles', async ({ page }) => {
	await page.goto('/');

	await expect(page).toHaveTitle('Tender Radar');
	await expect(page.getByRole('heading', { level: 1, name: 'Tender Radar' })).toBeVisible();
	await expect(page.getByRole('main')).toHaveCSS('padding', '24px');
});
