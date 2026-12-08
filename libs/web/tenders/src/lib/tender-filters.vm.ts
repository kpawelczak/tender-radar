export enum TenderSort {
	SCORE = 'score',
	DEADLINE = 'deadline',
	PUBLISHED = 'published',
}

export interface TenderFilters {
	search: string;
	/** From 0 to 100. 0 also lets through the tenders without a score. */
	minScore: number;
	sort: TenderSort;
	openOnly: boolean;
}

export const DEFAULT_FILTERS: TenderFilters = {
	search: '',
	minScore: 0,
	sort: TenderSort.SCORE,
	openOnly: true,
};

export const SCORE_STEP = 5;

export const SORT_OPTIONS: readonly { value: TenderSort; label: string }[] = [
	{ value: TenderSort.SCORE, label: 'Best score' },
	{ value: TenderSort.DEADLINE, label: 'Nearest deadline' },
	{ value: TenderSort.PUBLISHED, label: 'Newest' },
];

/** Anyone can edit the URL, so a value that makes no sense becomes the default. */
export function readFilters(params: Readonly<Record<string, unknown>>): TenderFilters {
	const { q, minScore, sort, closed } = params;
	return {
		search: typeof q === 'string' ? q : DEFAULT_FILTERS.search,
		minScore: readScore(minScore),
		sort: Object.values(TenderSort).find((value) => value === sort) ?? DEFAULT_FILTERS.sort,
		openOnly: closed !== 'true',
	};
}

/** Has only what differs from the default. */
export function toQueryParams(filters: TenderFilters): Record<string, string | number> {
	return {
		...(filters.search !== DEFAULT_FILTERS.search && { q: filters.search }),
		...(filters.minScore !== DEFAULT_FILTERS.minScore && { minScore: filters.minScore }),
		...(filters.sort !== DEFAULT_FILTERS.sort && { sort: filters.sort }),
		...(!filters.openOnly && { closed: 'true' }),
	};
}

function readScore(value: unknown): number {
	const score = Math.round(Number(value) / SCORE_STEP) * SCORE_STEP;
	return score >= 0 && score <= 100 ? score : DEFAULT_FILTERS.minScore;
}
