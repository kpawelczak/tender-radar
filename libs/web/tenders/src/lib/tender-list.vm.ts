import { TenderList, TenderListItem } from '@tender-radar/common/interface';
import { compareDeadlines, isPast, POLISH_TIME_ZONE, PolishTime } from '@tender-radar/common/utils';
import { Language } from '@tender-radar/web/core';
import { LoadState } from './load-state';
import { Marks } from './mark.vm';
import { provinces } from './place.vm';
import { TenderFilters, TenderSort } from './tender-filters.vm';

/** What the line above the list says. */
export enum ListStatus {
	LOADING = 'loading',
	/** There is nothing to count, because the tenders could not be loaded. */
	NOT_LOADED = 'notLoaded',
	EMPTY = 'empty',
	NO_MATCH = 'noMatch',
	SHOWN = 'shown',
}

const UPDATED_OPTIONS: Intl.DateTimeFormatOptions = {
	dateStyle: 'medium',
	timeStyle: 'short',
	timeZone: POLISH_TIME_ZONE,
};

const UPDATED_FORMATS: Readonly<Record<Language, Intl.DateTimeFormat>> = {
	[Language.POLISH]: new Intl.DateTimeFormat('pl', UPDATED_OPTIONS),
	[Language.ENGLISH]: new Intl.DateTimeFormat('en-GB', UPDATED_OPTIONS),
};

type Compare = (a: TenderListItem, b: TenderListItem) => number;

export function selectTenders(
	tenders: readonly TenderListItem[],
	marks: Marks,
	filters: TenderFilters,
	now: PolishTime | null,
): TenderListItem[] {
	const words = simplify(filters.search).split(/\s+/).filter(Boolean);
	return tenders
		.filter(
			(tender) =>
				(!filters.openOnly || isOpen(tender, now)) &&
				(filters.minScore === 0 || (tender.score?.value ?? -1) >= filters.minScore) &&
				(!filters.mark || marks.get(tender.id) === filters.mark) &&
				hasWords(tender, words),
		)
		.sort(compareBy(filters.sort, now));
}

export function toListStatus(
	{ content, isLoading }: LoadState<TenderList>,
	shown: number,
): ListStatus {
	if (!content) return isLoading ? ListStatus.LOADING : ListStatus.NOT_LOADED;
	if (!content.tenders.length) return ListStatus.EMPTY;
	return shown === 0 ? ListStatus.NO_MATCH : ListStatus.SHOWN;
}

/** When the tenders were last fetched, in Polish time like the deadlines. */
export function updatedLabel(list: TenderList | null, language: Language): string | null {
	if (!list?.fetchedAt) return null;
	const date = UPDATED_FORMATS[language].format(new Date(list.fetchedAt));
	return $localize`Updated ${date}:date:`;
}

/** Without the time, every tender counts as open until the app has started. */
function isOpen({ deadline }: TenderListItem, now: PolishTime | null): boolean {
	return !deadline || !now || !isPast(deadline, now);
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

function compareBy(sort: TenderSort, now: PolishTime | null): Compare {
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
function compareByDeadline(now: PolishTime | null): Compare {
	const group = (tender: TenderListItem) => (!isOpen(tender, now) ? 2 : tender.deadline ? 0 : 1);
	return (a, b) => {
		const order = a.deadline && b.deadline ? compareDeadlines(a.deadline, b.deadline) : 0;
		return group(a) - group(b) || (group(a) === 2 ? -order : order);
	};
}
