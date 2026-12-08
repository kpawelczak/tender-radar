import { Tender, TenderListItem, TenderScore } from '@tender-radar/common/interface';

export interface TenderStorage {
	/**
	 * The tenders that are open on this day (`YYYY-MM-DD`, in Polish time) or closed in the last 30
	 * days, in any order. One without a deadline is left out 90 days after it was published.
	 */
	list(today: string): Promise<TenderListItem[]>;

	/** Any saved tender, also one that is no longer on the list. */
	get(id: string): Promise<Tender | null>;

	/**
	 * Adds new tenders and replaces the saved ones with the same ID. A saved tender stays when it
	 * comes from a newer notice, so the order in which notices arrive doesn't matter. A saved
	 * score stays too, as long as the tender's `ScoredContent` is the same. Otherwise it's removed,
	 * and `hadScore` is set until the next score.
	 */
	save(tenders: readonly Tender[]): Promise<SaveResult>;

	/**
	 * Replaces the score of a tender. Saves nothing and returns false when the saved tender's
	 * `ScoredContent` is no longer the same as that of the given one, which was scored.
	 */
	saveScore(scored: Tender, score: TenderScore): Promise<boolean>;

	/** When the last fetch finished, or null before the first one. */
	fetchedAt(): Promise<Date | null>;

	saveFetchedAt(moment: Date): Promise<void>;
}

export interface SaveResult {
	added: number;
	/** Saved tenders replaced by a newer notice. */
	updated: number;
	/** The publication numbers of the notices that are too large for this storage. */
	tooLarge: string[];
}
