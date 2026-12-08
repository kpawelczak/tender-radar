import { Tender, TenderScore } from '@tender-radar/common/interface';

export interface TenderStorage {
	/** Every saved tender, in any order. */
	list(): Promise<Tender[]>;

	/**
	 * Adds new tenders and replaces the saved ones with the same ID. A saved tender stays when it
	 * comes from a newer notice, so the order in which notices arrive doesn't matter. A saved
	 * score stays too, as long as the tender's `ScoredContent` is the same. Otherwise it's removed,
	 * and `hadScore` is set until the next score.
	 */
	save(tenders: readonly Tender[]): Promise<SaveResult>;

	/** Replaces the tender's score. Throws when there is no tender with this ID. */
	saveScore(tenderId: string, score: TenderScore): Promise<void>;
}

export interface SaveResult {
	added: number;
	/** Saved tenders replaced by a newer notice. */
	updated: number;
}
