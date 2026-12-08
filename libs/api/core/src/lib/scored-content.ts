import { Tender } from '@tender-radar/common/interface';

/** The part of a tender that Claude reads. When it changes, the tender's score no longer holds. */
export type ScoredContent = Pick<Tender, 'title' | 'description' | 'lots' | 'categories' | 'place'>;

export function scoredContent(tender: ScoredContent): ScoredContent {
	const { title, description, lots, categories, place } = tender;
	return { title, description, lots, categories, place };
}
