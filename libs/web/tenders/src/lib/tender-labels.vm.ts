import { Fit, TenderDeadline, TenderListScore, TenderPlace } from '@tender-radar/common/interface';
import { daysUntil, isPast, PolishTime, toFit } from '@tender-radar/common/utils';
import { provinces } from './place.vm';

export interface ScoreLabel {
	value: number;
	reason: string;
	fit: Fit;
	label: string;
}

export interface DeadlineLabel {
	label: string;
	date: string | null;
	isUrgent: boolean;
}

const URGENT_DAYS = 10;

const FIT_LABELS: Readonly<Record<Fit, string>> = {
	[Fit.GOOD]: 'Good fit',
	[Fit.POSSIBLE]: 'Possible fit',
	[Fit.POOR]: 'Not a fit',
};

const DATE_FORMAT = new Intl.DateTimeFormat('en-GB', {
	day: 'numeric',
	month: 'short',
	year: 'numeric',
	timeZone: 'UTC',
});

/** Takes `YYYY-MM-DD`. */
export function toDateLabel(date: string): string {
	return DATE_FORMAT.format(new Date(date));
}

/** The towns, or the provinces when no town is given. */
export function placeNames(place: TenderPlace): string[] {
	return place.cities.length ? place.cities : provinces(place);
}

export function toScoreLabel({ value, reason }: TenderListScore): ScoreLabel {
	const fit = toFit(value);
	return { value, reason: reason.en, fit, label: FIT_LABELS[fit] };
}

export function toDeadlineLabel(deadline: TenderDeadline | null, now: PolishTime): DeadlineLabel {
	if (!deadline) return { label: 'No deadline given', date: null, isUrgent: false };

	const date = toDateLabel(deadline.date);
	if (isPast(deadline, now)) return { label: 'Closed', date, isUrgent: false };

	const days = daysUntil(deadline, now);
	if (days === 0) {
		const time = deadline.time ? `, ${deadline.time.slice(0, 5)}` : '';
		return { label: 'Closes today', date: date + time, isUrgent: true };
	}
	return {
		label: days === 1 ? '1 day left' : `${days} days left`,
		date,
		isUrgent: days <= URGENT_DAYS,
	};
}
