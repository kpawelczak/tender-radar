import { Locator } from '@playwright/test';

export class Header {
	private readonly languageSwitch: Locator;
	private readonly themeSwitch: Locator;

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
