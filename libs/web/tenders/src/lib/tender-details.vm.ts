import { TenderDetails } from '@tender-radar/common/interface';
import { PolishTime } from '@tender-radar/common/utils';
import {
	DeadlineLabel,
	placeNames,
	ScoreLabel,
	toDateLabel,
	toDeadlineLabel,
	toScoreLabel,
} from './tender-labels.vm';

export interface TenderDetailsView {
	title: string;
	link: string;
	/** All buyers and places in one line. */
	origin: string;
	score: ScoreLabel | null;
	requirements: string[];
	deadline: DeadlineLabel;
	facts: NoticeFact[];
}

export interface NoticeFact {
	label: string;
	value: string;
}

export function toDetails(tender: TenderDetails, now: PolishTime): TenderDetailsView {
	return {
		title: tender.title,
		link: tender.link,
		origin: [...tender.buyers, ...placeNames(tender.place)].join(', '),
		score: tender.score ? toScoreLabel(tender.score) : null,
		requirements: tender.score?.requirements.en ?? [],
		deadline: toDeadlineLabel(tender.deadline, now),
		facts: toFacts(tender),
	};
}

function toFacts({
	publicationNumber,
	publishedOn,
	categories,
	score,
}: TenderDetails): NoticeFact[] {
	const [category] = categories;
	return [
		{ label: 'Number', value: publicationNumber },
		{ label: 'Published', value: toDateLabel(publishedOn) },
		...(category ? [{ label: 'Category', value: `CPV ${category}` }] : []),
		...(score
			? [{ label: 'Scored by', value: `${score.model}, prompt version ${score.version}` }]
			: []),
	];
}
