import { TenderListItem } from '@tender-radar/common/interface';
import { PolishTime } from '@tender-radar/common/utils';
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

export function toCard(tender: TenderListItem, mark: Mark | null, now: PolishTime): TenderCard {
	const origin = [firstAndMore(tender.buyers), firstAndMore(placeNames(tender.place))];
	return {
		id: tender.id,
		title: tender.title,
		origin: origin.filter(Boolean).join(', '),
		score: tender.score ? toScoreLabel(tender.score) : null,
		deadline: toDeadlineLabel(tender.deadline, now),
		mark,
		isDimmed: mark === Mark.NOT_INTERESTING,
	};
}

function firstAndMore(names: string[]): string {
	return names.length > 1 ? `${names[0]} +${names.length - 1} more` : (names[0] ?? '');
}
