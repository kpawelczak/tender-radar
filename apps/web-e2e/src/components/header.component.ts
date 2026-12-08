import { Locator } from '@playwright/test';

export class Header {
	private readonly themeSwitch: Locator;

	constructor(root: Locator) {
		this.themeSwitch = root.getByTestId('theme-switch');
	}

	async switchTheme(): Promise<void> {
		await this.themeSwitch.click();
	}
}
