import { Fit } from '@tender-radar/common/interface';
import { tender, tenderScore } from '@tender-radar/common/interface/testing';
import { Language } from '@tender-radar/web/core';
import { toCard } from './tender-card.vm';
import { DeadlineStatus } from './tender-labels.vm';

describe('toCard', () => {
	const now = { date: '2026-12-08', time: '10:00:00' };

	it.each([
		{ value: 39, fit: Fit.POOR, label: 'Not a fit' },
		{ value: 40, fit: Fit.POSSIBLE, label: 'Possible fit' },
		{ value: 79, fit: Fit.POSSIBLE, label: 'Possible fit' },
		{ value: 80, fit: Fit.GOOD, label: 'Good fit' },
	])('shows "$label" for a score of $value', ({ value, fit, label }) => {
		const scored = tender({ score: tenderScore({ value }) });

		const card = toCard(scored, null, now, Language.ENGLISH);

		expect(card.score).toMatchObject({ value, fit, label });
	});

	it.each([
		{
			name: 'an open tender',
			day: '2026-12-19',
			daysLeft: 11,
			date: '19 Dec 2026',
			isUrgent: false,
		},
		{
			name: 'an urgent tender',
			day: '2026-12-18',
			daysLeft: 10,
			date: '18 Dec 2026',
			isUrgent: true,
		},
		{
			name: 'an urgent tender',
			day: '2026-12-09',
			daysLeft: 1,
			date: '9 Dec 2026',
			isUrgent: true,
		},
	])('shows $name when the days left are $daysLeft', ({ day, daysLeft, date, isUrgent }) => {
		const open = tender({ deadline: { date: day, time: '10:00:00' } });

		const card = toCard(open, null, now, Language.ENGLISH);

		expect(card.deadline).toEqual({ status: DeadlineStatus.OPEN, daysLeft, date, isUrgent });
	});

	it.each([
		{ name: 'the hour when it is given', time: '12:30:00', date: '8 Dec 2026, 12:30' },
		{ name: 'only the date when no time is given', time: null, date: '8 Dec 2026' },
	])('shows a tender that closes today with $name', ({ time, date }) => {
		const closesToday = tender({ deadline: { date: '2026-12-08', time } });

		const card = toCard(closesToday, null, now, Language.ENGLISH);

		expect(card.deadline).toEqual({
			status: DeadlineStatus.CLOSES_TODAY,
			daysLeft: 0,
			date,
			isUrgent: true,
		});
	});

	it('shows a tender as closed, and not urgent, after its deadline', () => {
		const closed = tender({ deadline: { date: '2026-12-08', time: '09:59:59' } });

		const card = toCard(closed, null, now, Language.ENGLISH);

		expect(card.deadline).toEqual({
			status: DeadlineStatus.CLOSED,
			daysLeft: 0,
			date: '8 Dec 2026',
			isUrgent: false,
		});
	});

	it('shows no date when no deadline is given', () => {
		const withoutDeadline = tender({ deadline: null });

		const card = toCard(withoutDeadline, null, now, Language.ENGLISH);

		expect(card.deadline).toEqual({
			status: DeadlineStatus.NOT_GIVEN,
			daysLeft: 0,
			date: null,
			isUrgent: false,
		});
	});

	it.each([
		{
			name: 'the buyer and the place',
			buyers: ['Wody Polskie'],
			cities: ['Pszczyna'],
			origin: 'Wody Polskie, Pszczyna',
		},
		{
			name: 'only the place when there is no buyer',
			buyers: [],
			cities: ['Pszczyna'],
			origin: 'Pszczyna',
		},
		{
			name: 'only the buyer when there is no place',
			buyers: ['Wody Polskie'],
			cities: [],
			origin: 'Wody Polskie',
		},
		{
			name: 'the first of several places, and how many more there are',
			buyers: ['Wody Polskie'],
			cities: ['Pszczyna', 'Tychy', 'Żory'],
			origin: 'Wody Polskie, Pszczyna +2 more',
		},
	])('shows $name', ({ buyers, cities, origin }) => {
		const placed = tender({ buyers, place: { cities, regions: [] } });

		const card = toCard(placed, null, now, Language.ENGLISH);

		expect(card.origin).toBe(origin);
	});
});
