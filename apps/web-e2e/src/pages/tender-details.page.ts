import { Locator, Page } from '@playwright/test';
import { Header } from '../components/header.component';
import { MarkButtons } from '../components/mark-buttons.component';
import { Language, LANGUAGE_PATHS } from './language';

export class TenderDetailsPage {
	readonly header: Header;
	readonly back: Locator;
	readonly status: Locator;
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
	private readonly retry: Locator;

	constructor(private readonly page: Page) {
		const root = page.locator('tr-tender-details-page');
		this.header = new Header(page.locator('tr-header'));
		this.back = root.getByTestId('back');
		this.status = root.getByRole('status');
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
		this.retry = root.getByTestId('retry');
	}

	async open(id: string, language = Language.POLISH): Promise<void> {
		await this.page.goto(`${LANGUAGE_PATHS[language]}/tenders/${id}`);
	}

	/** Doesn't wait for the scripts, so the page can be used before the app starts. */
	async openWithoutWaiting(id: string, query = ''): Promise<void> {
		await this.page.goto(`/tenders/${id}${query}`, { waitUntil: 'commit' });
	}

	async goToList(): Promise<void> {
		await this.back.click();
	}

	async tryAgain(): Promise<void> {
		await this.retry.click();
	}
}
