import { Fit, TenderDeadline, TenderListScore, TenderPlace } from '@tender-radar/common/interface';
import { daysUntil, isPast, PolishTime, toFit } from '@tender-radar/common/utils';
import { Language } from '@tender-radar/web/core';
import { provinces } from './place.vm';

export interface ScoreLabel {
	value: number;
	reason: string;
	fit: Fit;
	label: string;
}

export enum DeadlineStatus {
	NOT_GIVEN = 'notGiven',
	CLOSED = 'closed',
	CLOSES_TODAY = 'closesToday',
	OPEN = 'open',
	/** The days left wait until the app has started. Until then, only the date shows. */
	NOT_COUNTED = 'notCounted',
}

/** `tr-deadline-text` puts the status into words. */
export interface DeadlineLabel {
	status: DeadlineStatus;
	daysLeft: number;
	date: string | null;
	isUrgent: boolean;
}

const URGENT_DAYS = 10;

const FIT_LABELS: Readonly<Record<Fit, string>> = {
	[Fit.GOOD]: $localize`Good fit`,
	[Fit.POSSIBLE]: $localize`Possible fit`,
	[Fit.POOR]: $localize`Not a fit`,
};

const DATE_OPTIONS: Intl.DateTimeFormatOptions = {
	day: 'numeric',
	month: 'short',
	year: 'numeric',
	timeZone: 'UTC',
};

const DATE_FORMATS: Readonly<Record<Language, Intl.DateTimeFormat>> = {
	[Language.POLISH]: new Intl.DateTimeFormat('pl', DATE_OPTIONS),
	[Language.ENGLISH]: new Intl.DateTimeFormat('en-GB', DATE_OPTIONS),
};

/** Takes `YYYY-MM-DD`. */
export function toDateLabel(date: string, language: Language): string {
	return DATE_FORMATS[language].format(new Date(date));
}

/** The towns, or the provinces when no town is given. */
export function placeNames(place: TenderPlace): string[] {
	return place.cities.length ? place.cities : provinces(place);
}

export function toScoreLabel({ value, reason }: TenderListScore, language: Language): ScoreLabel {
	const fit = toFit(value);
	return { value, reason: reason[language], fit, label: FIT_LABELS[fit] };
}

export function toDeadlineLabel(
	deadline: TenderDeadline | null,
	now: PolishTime | null,
	language: Language,
): DeadlineLabel {
	if (!deadline) {
		return { status: DeadlineStatus.NOT_GIVEN, daysLeft: 0, date: null, isUrgent: false };
	}

	const date = toDateLabel(deadline.date, language);
	if (!now) return { status: DeadlineStatus.NOT_COUNTED, daysLeft: 0, date, isUrgent: false };
	if (isPast(deadline, now)) {
		return { status: DeadlineStatus.CLOSED, daysLeft: 0, date, isUrgent: false };
	}

	const daysLeft = daysUntil(deadline, now);
	if (daysLeft === 0) {
		const time = deadline.time ? `, ${deadline.time.slice(0, 5)}` : '';
		return { status: DeadlineStatus.CLOSES_TODAY, daysLeft, date: date + time, isUrgent: true };
	}
	return { status: DeadlineStatus.OPEN, daysLeft, date, isUrgent: daysLeft <= URGENT_DAYS };
}
