import { TenderListItem } from '@tender-radar/common/interface';
import { isPast, PolishTime } from '@tender-radar/common/utils';
import { SCORING_VERSION } from './scoring-prompt';

/**
 * The open tenders without a score from this model and version. Those without any score come
 * first, and the newest first among equals.
 */
export function scoringQueue(
	tenders: readonly TenderListItem[],
	model: string,
	now: PolishTime,
): TenderListItem[] {
	return tenders
		.filter(({ deadline }) => !deadline || !isPast(deadline, now))
		.filter(({ score }) => score?.model !== model || score.version !== SCORING_VERSION)
		.sort(
			(a, b) => Number(!!a.score) - Number(!!b.score) || b.publishedOn.localeCompare(a.publishedOn),
		);
}
