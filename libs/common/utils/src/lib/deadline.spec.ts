import { addDays } from './deadline';

describe('addDays', () => {
	// Only a time zone with clock changes has days of 23 and 25 hours.
	beforeEach(() => {
		vi.stubEnv('TZ', 'Europe/Warsaw');
	});

	afterEach(() => {
		vi.unstubAllEnvs();
	});

	it.each([
		{ name: 'the end of a month', date: '2026-04-30', days: 1, expected: '2026-05-01' },
		{ name: 'the end of a year', date: '2026-12-30', days: 3, expected: '2027-01-02' },
		{ name: 'February in a leap year', date: '2028-02-28', days: 1, expected: '2028-02-29' },
		{ name: 'February in another year', date: '2027-02-28', days: 1, expected: '2027-03-01' },
		{ name: 'the change to summer time', date: '2027-03-27', days: 2, expected: '2027-03-29' },
		{ name: 'the change to winter time', date: '2026-10-24', days: 2, expected: '2026-10-26' },
	])('gives $expected for $date and $days more, over $name', ({ date, days, expected }) => {
		expect(addDays(date, days)).toBe(expected);
	});
});
