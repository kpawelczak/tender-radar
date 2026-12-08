import { Locator } from '@playwright/test';

export class TenderCard {
	readonly title: Locator;
	readonly origin: Locator;
	readonly score: Locator;
	readonly reason: Locator;
	readonly deadline: Locator;

	constructor(root: Locator) {
		this.title = root.getByTestId('title');
		this.origin = root.getByTestId('origin');
		this.score = root.getByTestId('score');
		this.reason = root.getByTestId('reason');
		this.deadline = root.getByTestId('deadline');
	}
}
