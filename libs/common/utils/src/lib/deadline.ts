import { TenderDeadline } from '@tender-radar/common/interface';

/** A moment as a clock in Poland shows it, so it can be compared with a deadline. */
export interface PolishTime {
	/** `YYYY-MM-DD` */
	date: string;
	/** `HH:mm:ss` */
	time: string;
}

export const POLISH_TIME_ZONE = 'Europe/Warsaw';

const MILLISECONDS_IN_DAY = 24 * 60 * 60 * 1000;

/** The Swedish format is the same as ours: `2026-12-08 10:00:00`. */
const POLISH_CLOCK = new Intl.DateTimeFormat('sv-SE', {
	timeZone: POLISH_TIME_ZONE,
	dateStyle: 'short',
	timeStyle: 'medium',
});

export function toPolishTime(moment: Date): PolishTime {
	const [date, time] = POLISH_CLOCK.format(moment).split(' ');
	return { date, time };
}

export function isPast(deadline: TenderDeadline, now: PolishTime): boolean {
	return compareDeadlines(deadline, now) < 0;
}

/** Puts the earlier one first. Without a time, a deadline lasts until the end of its day. */
export function compareDeadlines(a: TenderDeadline, b: TenderDeadline): number {
	const [momentA, momentB] = [a, b].map(({ date, time }) => `${date} ${time ?? '23:59:59'}`);
	if (momentA === momentB) return 0;
	return momentA < momentB ? -1 : 1;
}

/** Takes and gives `YYYY-MM-DD`. */
export function addDays(date: string, days: number): string {
	return new Date(Date.parse(date) + days * MILLISECONDS_IN_DAY).toISOString().slice(0, 10);
}

/** Counts calendar days, so a deadline tomorrow morning is 1 day away all day today. */
export function daysUntil(deadline: TenderDeadline, now: PolishTime): number {
	return (Date.parse(deadline.date) - Date.parse(now.date)) / MILLISECONDS_IN_DAY;
}
