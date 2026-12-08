import { TenderDeadline, TenderListItem, TenderScore } from '@tender-radar/common/interface';
import { daysUntil, isPast, PolishTime } from '@tender-radar/common/utils';
import { provinces } from './place.vm';

export enum Fit {
	GOOD = 'good',
	POSSIBLE = 'possible',
	POOR = 'poor',
}

export interface TenderCard {
	id: string;
	title: string;
	link: string;
	/** The buyer and the place in one line. */
	origin: string;
	score: ScoreLabel | null;
	deadline: DeadlineLabel;
}

export interface ScoreLabel extends TenderScore {
	fit: Fit;
	label: string;
}

export interface DeadlineLabel {
	label: string;
	date: string | null;
	isUrgent: boolean;
}

/** The lowest scores of a good and a possible fit. Placeholders until scoring is measured (#7). */
const GOOD_SCORE = 80;
const POSSIBLE_SCORE = 40;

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

export function toCard(tender: TenderListItem, now: PolishTime): TenderCard {
	const { buyers, place } = tender;
	const places = place.cities.length ? place.cities : provinces(place);
	return {
		id: tender.id,
		title: tender.title,
		link: tender.link,
		origin: [firstAndMore(buyers), firstAndMore(places)].filter(Boolean).join(', '),
		score: tender.score ? toScoreLabel(tender.score) : null,
		deadline: toDeadlineLabel(tender.deadline, now),
	};
}

function firstAndMore(names: string[]): string {
	return names.length > 1 ? `${names[0]} +${names.length - 1} more` : (names[0] ?? '');
}

function toScoreLabel(score: TenderScore): ScoreLabel {
	const fit = toFit(score.value);
	return { ...score, fit, label: FIT_LABELS[fit] };
}

function toFit(score: number): Fit {
	if (score >= GOOD_SCORE) return Fit.GOOD;
	return score >= POSSIBLE_SCORE ? Fit.POSSIBLE : Fit.POOR;
}

function toDeadlineLabel(deadline: TenderDeadline | null, now: PolishTime): DeadlineLabel {
	if (!deadline) return { label: 'No deadline given', date: null, isUrgent: false };

	const date = DATE_FORMAT.format(new Date(deadline.date));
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
