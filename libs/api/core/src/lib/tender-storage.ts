import { Tender } from '@tender-radar/common/interface';

export interface TenderStorage {
	/**
	 * Adds new tenders and replaces the saved ones with the same ID. A saved tender stays when it
	 * comes from a newer notice, so the order in which notices arrive doesn't matter.
	 */
	save(tenders: readonly Tender[]): Promise<SaveResult>;
}

export interface SaveResult {
	added: number;
	/** Saved tenders replaced by a newer notice. */
	updated: number;
}
