import { Mark } from './mark.vm';
import { DEFAULT_FILTERS, readFilters, toQueryParams } from './tender-filters.vm';

describe('readFilters', () => {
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
	it.each(Object.values(Mark))('has the mark %s', (mark) => {
		expect(toQueryParams({ ...DEFAULT_FILTERS, mark })).toEqual({ mark });
	});

	it('drops an unknown mark from the address', () => {
		const filters = readFilters({ mark: 'maybe', q: 'rzeka' });

		expect(toQueryParams(filters)).toEqual({ q: 'rzeka' });
	});
});
