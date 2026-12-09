import { Mark } from './mark.vm';
import {
	DEFAULT_FILTERS,
	readFilters,
	TenderFilters,
	TenderSort,
	toQueryParams,
} from './tender-filters.vm';

describe('readFilters', () => {
	it('gives the defaults without any parameters', () => {
		expect(readFilters({})).toEqual(DEFAULT_FILTERS);
	});

	it('gives the defaults for repeated parameters', () => {
		const params = {
			q: ['rzeka', 'park'],
			minScore: ['40', '60'],
			sort: [TenderSort.DEADLINE, TenderSort.PUBLISHED],
			closed: ['true', 'true'],
		};

		expect(readFilters(params)).toEqual(DEFAULT_FILTERS);
	});

	it('gives the default sort for an unknown one', () => {
		expect(readFilters({ sort: 'price' }).sort).toBe(DEFAULT_FILTERS.sort);
	});

	it.each([
		{ value: '0', minScore: 0 },
		{ value: '55', minScore: 55 },
		{ value: '100', minScore: 100 },
		{ value: '52', minScore: 50 },
		{ value: '53', minScore: 55 },
		{ value: '-5', minScore: DEFAULT_FILTERS.minScore },
		{ value: '105', minScore: DEFAULT_FILTERS.minScore },
		{ value: 'high', minScore: DEFAULT_FILTERS.minScore },
	])('reads the minimum score "$value" as $minScore', ({ value, minScore }) => {
		expect(readFilters({ minScore: value }).minScore).toBe(minScore);
	});

	it.each([
		// Shared links have these values, so a rename must fail here.
		{ value: 'interesting', mark: Mark.INTERESTING },
		{ value: 'notInteresting', mark: Mark.NOT_INTERESTING },
		{ value: 'maybe', mark: null },
		{ value: '', mark: null },
		{ value: ['interesting', 'notInteresting'], mark: null },
		{ value: undefined, mark: null },
	])('reads the mark $value as $mark', ({ value, mark }) => {
		expect(readFilters({ mark: value }).mark).toBe(mark);
	});

	it('keeps the other filters next to an unknown mark', () => {
		const filters = readFilters({ mark: 'maybe', q: 'rzeka' });

		expect(filters).toEqual({ ...DEFAULT_FILTERS, search: 'rzeka' });
	});
});

describe('toQueryParams', () => {
	it('has nothing for the defaults', () => {
		expect(toQueryParams(DEFAULT_FILTERS)).toEqual({});
	});

	it('gives parameters that are read back as the same filters', () => {
		const filters: TenderFilters = {
			search: 'wody polskie',
			minScore: 40,
			mark: Mark.INTERESTING,
			sort: TenderSort.PUBLISHED,
			openOnly: false,
		};

		const params = toQueryParams(filters);

		expect(readFilters(params)).toEqual(filters);
	});

	it.each(Object.values(Mark))('has the mark %s', (mark) => {
		expect(toQueryParams({ ...DEFAULT_FILTERS, mark })).toEqual({ mark });
	});

	it('drops an unknown mark from the address', () => {
		const filters = readFilters({ mark: 'maybe', q: 'rzeka' });

		expect(toQueryParams(filters)).toEqual({ q: 'rzeka' });
	});
});
