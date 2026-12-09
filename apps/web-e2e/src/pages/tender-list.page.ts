import { Locator, Page } from '@playwright/test';
import { Header } from '../components/header.component';
import { TenderCard } from '../components/tender-card.component';
import { TenderFilters } from '../components/tender-filters.component';
import { Language, LANGUAGE_PATHS } from './language';

export class TenderListPage {
	readonly document: Locator;
	readonly background: Locator;
	readonly header: Header;
	readonly filters: TenderFilters;
	readonly titles: Locator;
	readonly status: Locator;
	readonly updated: Locator;
	readonly error: Locator;
	private readonly cards: Locator;
	private readonly clear: Locator;
	private readonly retry: Locator;

	constructor(private readonly page: Page) {
		const root = page.locator('tr-tender-list-page');
		this.document = page.locator('html');
		this.background = page.locator('body');
		this.header = new Header(page.locator('tr-header'));
		this.filters = new TenderFilters(root.locator('tr-tender-filters'));
		this.cards = root.locator('tr-tender-card');
		this.titles = this.cards.getByTestId('title');
		this.status = root.getByTestId('status');
		this.updated = root.getByTestId('updated');
		this.error = root.getByTestId('error');
		this.clear = root.getByTestId('clear');
		this.retry = root.getByTestId('retry');
	}

	card(title: string): TenderCard {
		return new TenderCard(this.cards.filter({ hasText: title }));
	}

	async open(language = Language.POLISH): Promise<void> {
		await this.page.goto(`${LANGUAGE_PATHS[language]}/`);
	}

	/** Doesn't wait for the scripts, so the page can be used before the app starts. */
	async openWithoutWaiting(query = ''): Promise<void> {
		await this.page.goto(`/${query}`, { waitUntil: 'commit' });
	}

	async clearFilters(): Promise<void> {
		await this.clear.click();
	}

	async tryAgain(): Promise<void> {
		await this.retry.click();
	}
}
