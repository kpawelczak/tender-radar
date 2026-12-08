import { Locator, Page } from '@playwright/test';
import { MarkButtons } from '../components/mark-buttons.component';

export class TenderDetailsPage {
	readonly title: Locator;
	readonly origin: Locator;
	readonly score: Locator;
	readonly deadline: Locator;
	readonly marks: MarkButtons;
	readonly notice: Locator;
	readonly reason: Locator;
	readonly requirements: Locator;
	readonly facts: Locator;
	readonly missing: Locator;
	readonly error: Locator;
	private readonly back: Locator;
	private readonly retry: Locator;

	constructor(private readonly page: Page) {
		const root = page.locator('tr-tender-details-page');
		this.title = root.getByTestId('title');
		this.origin = root.getByTestId('origin');
		this.score = root.locator('tr-score-panel');
		this.deadline = root.getByTestId('deadline');
		this.marks = new MarkButtons(root.locator('tr-mark-buttons'));
		this.notice = root.getByTestId('notice');
		this.reason = root.getByTestId('reason');
		this.requirements = root.getByTestId('requirements').getByRole('listitem');
		this.facts = root.getByTestId('facts');
		this.missing = root.getByTestId('missing');
		this.error = root.getByTestId('error');
		this.back = root.getByTestId('back');
		this.retry = root.getByTestId('retry');
	}

	async open(id: string): Promise<void> {
		await this.page.goto(`/tenders/${id}`);
	}

	async goToList(): Promise<void> {
		await this.back.click();
	}

	async tryAgain(): Promise<void> {
		await this.retry.click();
	}
}
