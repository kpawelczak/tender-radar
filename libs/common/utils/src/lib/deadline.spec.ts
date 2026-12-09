import { addDays, compareDeadlines, daysUntil, isPast, toPolishTime } from './deadline';

describe('toPolishTime', () => {
	it.each([
		{ name: 'summer time', moment: '2026-07-01T10:00:00Z', date: '2026-07-01', time: '12:00:00' },
		{ name: 'winter time', moment: '2026-12-08T10:00:00Z', date: '2026-12-08', time: '11:00:00' },
		{
			name: 'a moment that is already the next day in Poland',
			moment: '2026-12-31T23:30:00Z',
			date: '2027-01-01',
			time: '00:30:00',
		},
	])('gives the Polish date and time for $name', ({ moment, date, time }) => {
		expect(toPolishTime(new Date(moment))).toEqual({ date, time });
	});
});

describe('isPast', () => {
	it.each([
		{ time: '10:00:00', now: '09:59:59', expected: false },
		{ time: '10:00:00', now: '10:00:00', expected: false },
		{ time: '10:00:00', now: '10:00:01', expected: true },
		{ time: null, now: '23:59:59', expected: false },
	])('is $expected at $now for a deadline today with the time $time', ({ time, now, expected }) => {
		const deadline = { date: '2026-12-08', time };

		expect(isPast(deadline, { date: '2026-12-08', time: now })).toBe(expected);
	});

	it('is true on the next day for a deadline without a time', () => {
		const deadline = { date: '2026-12-08', time: null };

		expect(isPast(deadline, { date: '2026-12-09', time: '00:00:00' })).toBe(true);
	});
});

describe('daysUntil', () => {
	it.each([
		{ name: 'today', today: '2026-12-08', date: '2026-12-08', days: 0 },
		{ name: 'tomorrow', today: '2026-12-08', date: '2026-12-09', days: 1 },
		{
			name: 'a day after the change to summer time',
			today: '2027-03-27',
			date: '2027-03-29',
			days: 2,
		},
		{ name: 'a day in the next year', today: '2026-12-30', date: '2027-01-02', days: 3 },
	])('is $days for $name', ({ today, date, days }) => {
		const deadline = { date, time: '10:00:00' };

		expect(daysUntil(deadline, { date: today, time: '10:00:00' })).toBe(days);
	});

	it('is 1 late in the evening for a deadline tomorrow morning', () => {
		const deadline = { date: '2026-12-09', time: '08:00:00' };

		expect(daysUntil(deadline, { date: '2026-12-08', time: '23:00:00' })).toBe(1);
	});
});

describe('compareDeadlines', () => {
	it('puts a deadline with a time before one on the same day without it', () => {
		const withTime = { date: '2026-12-08', time: '10:00:00' };
		const withoutTime = { date: '2026-12-08', time: null };

		const sorted = [withoutTime, withTime].sort(compareDeadlines);

		expect(sorted).toEqual([withTime, withoutTime]);
	});

	it('puts the earlier day first, even when it has no time', () => {
		const earlier = { date: '2026-12-08', time: null };
		const later = { date: '2026-12-09', time: '08:00:00' };

		const sorted = [later, earlier].sort(compareDeadlines);

		expect(sorted).toEqual([earlier, later]);
	});
});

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
