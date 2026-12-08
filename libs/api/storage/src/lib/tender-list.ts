import { Tender, TenderListItem } from '@tender-radar/common/interface';
import { addDays } from '@tender-radar/common/utils';

const DAYS_AFTER_DEADLINE = 30;
const DAYS_WITHOUT_DEADLINE = 90;

/** The last day (`YYYY-MM-DD`) on which the tender is on the list. */
export function lastListedOn({ deadline, publishedOn }: Tender): string {
	return deadline
		? addDays(deadline.date, DAYS_AFTER_DEADLINE)
		: addDays(publishedOn, DAYS_WITHOUT_DEADLINE);
}

export function toListItem(
	tender: Omit<Tender, 'description' | 'lots' | 'categories'>,
): TenderListItem {
	const { id, publicationNumber, publishedOn, link, title, buyers, deadline, place } = tender;
	const item = { id, publicationNumber, publishedOn, link, title, buyers, deadline, place };
	if (!tender.score) return item;

	const { value, reason, model, version } = tender.score;
	return { ...item, score: { value, reason, model, version } };
}
