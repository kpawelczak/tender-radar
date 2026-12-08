import { Locator, Page } from '@playwright/test';

export class StartPage {
	readonly content: Locator;
	readonly title: Locator;

	constructor(private readonly page: Page) {
		const root = page.locator('tr-start-page');
		this.content = root.getByRole('main');
		this.title = root.getByTestId('title');
	}

	async open(): Promise<void> {
		await this.page.goto('/');
	}
}
