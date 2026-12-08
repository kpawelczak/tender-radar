import { Locator } from '@playwright/test';

export class MarkButtons {
	readonly interesting: Locator;
	readonly notInteresting: Locator;

	constructor(root: Locator) {
		this.interesting = root.getByTestId('interesting');
		this.notInteresting = root.getByTestId('not-interesting');
	}

	async toggleInteresting(): Promise<void> {
		await this.interesting.click();
	}

	async toggleNotInteresting(): Promise<void> {
		await this.notInteresting.click();
	}
}
