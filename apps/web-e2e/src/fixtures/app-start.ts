import { Locator, Page } from '@playwright/test';

const SCRIPTS_URL = '**/*.js';

/** On an element that was in the HTML before the app started. The app never sets it. */
export const RENDERED = 'data-rendered';

/** The app never starts, so the page stays as the build rendered it. */
export async function blockScripts(page: Page): Promise<void> {
	await page.route(SCRIPTS_URL, (route) => route.abort());
}

/** The app doesn't start until the returned function is called. */
export async function holdScripts(page: Page): Promise<() => void> {
	let startApp = (): void => undefined;
	const started = new Promise<void>((resolve) => (startApp = resolve));
	await page.route(SCRIPTS_URL, async (route) => {
		await started;
		await route.continue();
	});

	return startApp;
}

/** Elements that the app creates again don't have the attribute. */
export async function tagRendered(...elements: Locator[]): Promise<void> {
	for (const element of elements) {
		await element.evaluate((node, name) => node.setAttribute(name, ''), RENDERED);
	}
}

/** The returned list grows with every error from now on. */
export function collectErrors(page: Page): string[] {
	const errors: string[] = [];
	page.on('pageerror', (error) => errors.push(error.message));
	page.on('console', (message) => {
		if (message.type() === 'error') errors.push(message.text());
	});

	return errors;
}
