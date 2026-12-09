import { TenderListItem } from '@tender-radar/common/interface';
import { PolishTime } from '@tender-radar/common/utils';
import { Language } from '@tender-radar/web/core';
import { Mark } from './mark.vm';
import {
	DeadlineLabel,
	placeNames,
	ScoreLabel,
	toDeadlineLabel,
	toScoreLabel,
} from './tender-labels.vm';

export interface TenderCard {
	id: string;
	title: string;
	/** The buyer and the place in one line. */
	origin: string;
	score: ScoreLabel | null;
	deadline: DeadlineLabel;
	mark: Mark | null;
	isDimmed: boolean;
}

export function toCard(
	tender: TenderListItem,
	mark: Mark | null,
	now: PolishTime | null,
	language: Language,
): TenderCard {
	const origin = [firstAndMore(tender.buyers), firstAndMore(placeNames(tender.place))];
	return {
		id: tender.id,
		title: tender.title,
		origin: origin.filter(Boolean).join(', '),
		score: tender.score ? toScoreLabel(tender.score, language) : null,
		deadline: toDeadlineLabel(tender.deadline, now, language),
		mark,
		isDimmed: mark === Mark.NOT_INTERESTING,
	};
}

function firstAndMore(names: string[]): string {
	const [first = '', ...others] = names;
	return others.length ? $localize`${first}:name: +${others.length}:count: more` : first;
}
