import { Locator } from '@playwright/test';

export class Header {
	readonly themeSwitch: Locator;
	private readonly languageSwitch: Locator;

	constructor(root: Locator) {
		this.languageSwitch = root.getByTestId('language-switch');
		this.themeSwitch = root.getByTestId('theme-switch');
	}

	async switchLanguage(): Promise<void> {
		await this.languageSwitch.click();
	}

	async switchTheme(): Promise<void> {
		await this.themeSwitch.click();
	}
}
