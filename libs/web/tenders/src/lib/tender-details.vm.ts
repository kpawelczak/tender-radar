import { TenderDetails } from '@tender-radar/common/interface';
import { PolishTime } from '@tender-radar/common/utils';
import { Language } from '@tender-radar/web/core';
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

export function toDetails(
	tender: TenderDetails,
	now: PolishTime | null,
	language: Language,
): TenderDetailsView {
	return {
		title: tender.title,
		link: tender.link,
		origin: [...tender.buyers, ...placeNames(tender.place)].join(', '),
		score: tender.score ? toScoreLabel(tender.score, language) : null,
		requirements: tender.score?.requirements[language] ?? [],
		deadline: toDeadlineLabel(tender.deadline, now, language),
		facts: toFacts(tender, language),
	};
}

function toFacts(
	{ publicationNumber, publishedOn, categories, score }: TenderDetails,
	language: Language,
): NoticeFact[] {
	const [category] = categories;
	return [
		{ label: $localize`Number`, value: publicationNumber },
		{ label: $localize`Published`, value: toDateLabel(publishedOn, language) },
		...(category ? [{ label: $localize`Category`, value: `CPV ${category}` }] : []),
		...(score
			? [
					{
						label: $localize`Scored by`,
						value: $localize`${score.model}:model:, prompt version ${score.version}:version:`,
					},
				]
			: []),
	];
}
