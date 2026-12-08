import { Locator } from '@playwright/test';
import { TenderDetailsPage } from '../pages/tender-details.page';
import { MarkButtons } from './mark-buttons.component';

export class TenderCard {
	readonly title: Locator;
	readonly origin: Locator;
	readonly score: Locator;
	readonly reason: Locator;
	readonly deadline: Locator;
	readonly marks: MarkButtons;

	constructor(private readonly root: Locator) {
		this.title = root.getByTestId('title');
		this.origin = root.getByTestId('origin');
		this.score = root.getByTestId('score');
		this.reason = root.getByTestId('reason');
		this.deadline = root.getByTestId('deadline');
		this.marks = new MarkButtons(root.locator('tr-mark-buttons'));
	}

	async open(): Promise<TenderDetailsPage> {
		await this.title.click();

		return new TenderDetailsPage(this.root.page());
	}
}
