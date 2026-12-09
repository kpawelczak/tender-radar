import { TenderListItem } from '@tender-radar/common/interface';
import { tender, tenderScore } from '@tender-radar/common/interface/testing';
import { DEFAULT_FILTERS, TenderSort } from './tender-filters.vm';
import { ListStatus, selectTenders, toListStatus } from './tender-list.vm';

function ids(tenders: TenderListItem[]): string[] {
	return tenders.map(({ id }) => id);
}

describe('selectTenders', () => {
	const now = { date: '2026-12-08', time: '10:00:00' };

	it('keeps a tender with exactly the minimum score', () => {
		const tenders = [
			tender({ id: 'below', score: tenderScore({ value: 54 }) }),
			tender({ id: 'equal', score: tenderScore({ value: 55 }) }),
		];

		const result = selectTenders(tenders, new Map(), { ...DEFAULT_FILTERS, minScore: 55 }, now);

		expect(ids(result)).toEqual(['equal']);
	});

	it('puts a score of 0 before a tender without a score', () => {
		const deadline = { date: '2026-12-20', time: null };
		const tenders = [
			tender({ id: 'not scored', deadline }),
			tender({ id: 'zero', deadline, score: tenderScore({ value: 0 }) }),
		];

		const result = selectTenders(tenders, new Map(), DEFAULT_FILTERS, now);

		expect(ids(result)).toEqual(['zero', 'not scored']);
	});

	it('puts the nearest deadline first when the scores are equal', () => {
		const score = tenderScore({ value: 70 });
		const tenders = [
			tender({ id: 'later', score, deadline: { date: '2026-12-20', time: null } }),
			tender({ id: 'sooner', score, deadline: { date: '2026-12-10', time: null } }),
		];

		const result = selectTenders(tenders, new Map(), DEFAULT_FILTERS, now);

		expect(ids(result)).toEqual(['sooner', 'later']);
	});

	it('puts closed tenders after the others, the last one to close first', () => {
		const tenders = [
			tender({ id: 'closed in November', deadline: { date: '2026-11-30', time: null } }),
			tender({ id: 'closed yesterday', deadline: { date: '2026-12-07', time: null } }),
			tender({ id: 'no deadline', deadline: null }),
			tender({ id: 'open', deadline: { date: '2026-12-20', time: null } }),
		];
		const filters = { ...DEFAULT_FILTERS, openOnly: false, sort: TenderSort.DEADLINE };

		const result = selectTenders(tenders, new Map(), filters, now);

		expect(ids(result)).toEqual(['open', 'no deadline', 'closed yesterday', 'closed in November']);
	});

	it('finds a tender by words from its title, buyer, town and province', () => {
		const title = 'Projekt wału';
		const buyers = ['Wody Polskie'];
		const regions = ['PL22C'];
		const tenders = [
			tender({ id: 'every word', title, buyers, place: { cities: ['Żory'], regions } }),
			tender({ id: 'another town', title, buyers, place: { cities: ['Tychy'], regions } }),
		];
		const filters = { ...DEFAULT_FILTERS, search: 'wału polskie żory śląskie' };

		const result = selectTenders(tenders, new Map(), filters, now);

		expect(ids(result)).toEqual(['every word']);
	});

	it('keeps every tender for a search of only spaces', () => {
		const tenders = [tender({ id: 'first' }), tender({ id: 'second' })];

		const result = selectTenders(tenders, new Map(), { ...DEFAULT_FILTERS, search: '   ' }, now);

		expect(ids(result)).toEqual(['first', 'second']);
	});

	// The sentence has every Polish letter with an accent.
	it.each([
		{ title: 'Zażółć gęślą jaźń', search: 'zazolc gesla jazn' },
		{ title: 'ZAŻÓŁĆ GĘŚLĄ JAŹŃ', search: 'zazolc gesla jazn' },
		{ title: 'Zazolc gesla jazn', search: 'zażółć gęślą jaźń' },
	])('finds "$title" by "$search"', ({ title, search }) => {
		const tenders = [tender({ id: 'match', title }), tender({ id: 'other', title: 'Park' })];

		const result = selectTenders(tenders, new Map(), { ...DEFAULT_FILTERS, search }, now);

		expect(ids(result)).toEqual(['match']);
	});
});

describe('toListStatus', () => {
	it('is loading during the first request', () => {
		const state = { content: null, isLoading: true, hasFailed: false };

		expect(toListStatus(state, 0)).toBe(ListStatus.LOADING);
	});

	it('is not loaded when the first request failed', () => {
		const state = { content: null, isLoading: false, hasFailed: true };

		expect(toListStatus(state, 0)).toBe(ListStatus.NOT_LOADED);
	});

	it('is empty when there are no tenders at all', () => {
		const content = { fetchedAt: null, tenders: [] };

		expect(toListStatus({ content, isLoading: false, hasFailed: false }, 0)).toBe(ListStatus.EMPTY);
	});

	it.each([
		{ name: 'no match when nothing matches', shown: 0, status: ListStatus.NO_MATCH },
		{ name: 'shown when one tender matches', shown: 1, status: ListStatus.SHOWN },
	])('is $name', ({ shown, status }) => {
		const content = { fetchedAt: null, tenders: [tender()] };

		expect(toListStatus({ content, isLoading: false, hasFailed: false }, shown)).toBe(status);
	});
});
