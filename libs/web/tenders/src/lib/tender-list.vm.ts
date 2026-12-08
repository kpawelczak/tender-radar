import { TenderList, TenderListItem } from '@tender-radar/common/interface';
import { compareDeadlines, isPast, POLISH_TIME_ZONE, PolishTime } from '@tender-radar/common/utils';
import { provinces } from './place.vm';
import { TenderFilters, TenderSort } from './tender-filters.vm';

export interface LoadState {
	/** The last one that was loaded. It stays when a later request fails. */
	list: TenderList | null;
	isLoading: boolean;
	hasFailed: boolean;
}

const UPDATED_FORMAT = new Intl.DateTimeFormat('en-GB', {
	dateStyle: 'medium',
	timeStyle: 'short',
	timeZone: POLISH_TIME_ZONE,
});

type Compare = (a: TenderListItem, b: TenderListItem) => number;

export function selectTenders(
	tenders: readonly TenderListItem[],
	filters: TenderFilters,
	now: PolishTime,
): TenderListItem[] {
	const words = simplify(filters.search).split(/\s+/).filter(Boolean);
	return tenders
		.filter(
			(tender) =>
				(!filters.openOnly || isOpen(tender, now)) &&
				(filters.minScore === 0 || (tender.score?.value ?? -1) >= filters.minScore) &&
				hasWords(tender, words),
		)
		.sort(compareBy(filters.sort, now));
}

/** Empty when there is nothing to count, because the tenders could not be loaded. */
export function statusLabel({ list, isLoading }: LoadState, shown: number): string {
	if (isLoading) return 'Loading the tenders…';
	if (!list) return '';
	if (!list.tenders.length) return 'There are no tenders yet.';
	if (shown === 0) return 'No tenders match these filters.';
	return shown === 1 ? '1 tender' : `${shown} tenders`;
}

/** When the tenders were last fetched, in Polish time like the deadlines. */
export function updatedLabel({ list }: LoadState): string | null {
	return list?.fetchedAt ? `Updated ${UPDATED_FORMAT.format(new Date(list.fetchedAt))}` : null;
}

function isOpen({ deadline }: TenderListItem, now: PolishTime): boolean {
	return !deadline || !isPast(deadline, now);
}

function hasWords(tender: TenderListItem, words: string[]): boolean {
	if (!words.length) return true;
	const { title, buyers, place } = tender;
	const text = simplify([title, ...buyers, ...place.cities, ...provinces(place)].join(' '));
	return words.every((word) => text.includes(word));
}

/** Drops case and accents. Unlike the other Polish letters, ł has no plain letter inside it. */
function simplify(text: string): string {
	return text
		.toLowerCase()
		.normalize('NFD')
		.replace(/\p{Diacritic}/gu, '')
		.replaceAll('ł', 'l');
}

function compareBy(sort: TenderSort, now: PolishTime): Compare {
	const byDeadline = compareByDeadline(now);
	switch (sort) {
		case TenderSort.SCORE:
			return (a, b) => (b.score?.value ?? -1) - (a.score?.value ?? -1) || byDeadline(a, b);
		case TenderSort.DEADLINE:
			return byDeadline;
		case TenderSort.PUBLISHED:
			return (a, b) => b.publishedOn.localeCompare(a.publishedOn) || byDeadline(a, b);
	}
}

/** The nearest deadline first, then the tenders without one, then the closed ones, latest first. */
function compareByDeadline(now: PolishTime): Compare {
	const group = (tender: TenderListItem) => (!isOpen(tender, now) ? 2 : tender.deadline ? 0 : 1);
	return (a, b) => {
		const order = a.deadline && b.deadline ? compareDeadlines(a.deadline, b.deadline) : 0;
		return group(a) - group(b) || (group(a) === 2 ? -order : order);
	};
}
