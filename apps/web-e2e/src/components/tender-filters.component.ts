import { Locator } from '@playwright/test';

export class TenderFilters {
	readonly search: Locator;
	readonly minScore: Locator;
	readonly mark: Locator;
	readonly sort: Locator;
	readonly openOnly: Locator;

	constructor(root: Locator) {
		this.search = root.getByTestId('search');
		this.minScore = root.getByTestId('min-score');
		this.mark = root.getByTestId('mark');
		this.sort = root.getByTestId('sort');
		this.openOnly = root.getByTestId('open-only');
	}

	async searchFor(text: string): Promise<void> {
		await this.search.fill(text);
	}

	async typeInSearch(text: string): Promise<void> {
		await this.search.pressSequentially(text);
	}

	async requireScore(score: number): Promise<void> {
		await this.minScore.fill(String(score));
	}

	async showMarked(value: 'interesting' | 'notInteresting'): Promise<void> {
		await this.mark.selectOption(value);
	}

	async sortBy(value: 'score' | 'deadline' | 'published'): Promise<void> {
		await this.sort.selectOption(value);
	}

	async includeClosed(): Promise<void> {
		await this.openOnly.uncheck();
	}
}
