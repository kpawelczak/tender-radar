import { isDeepStrictEqual } from 'node:util';
import { scoredContent } from '@tender-radar/api/core';
import { Tender } from '@tender-radar/common/interface';
import { comparePublicationNumbers } from './compare-publication-numbers';

export enum Change {
	ADDED = 'added',
	/** A newer notice replaced the saved one. */
	UPDATED = 'updated',
	/** The job now reads the same notice differently. */
	REREAD = 'reread',
	NONE = 'none',
}

export interface MergedTender {
	tender: Tender;
	change: Change;
}

/** What to keep when a tender is fetched that may already be saved. */
export function mergeTender(fetched: Tender, saved: Tender | undefined): MergedTender {
	if (!saved) return { tender: fetched, change: Change.ADDED };

	const order = comparePublicationNumbers(fetched.publicationNumber, saved.publicationNumber);
	if (order < 0) return { tender: saved, change: Change.NONE };

	const tender = keepScore(fetched, saved);
	if (order > 0) return { tender, change: Change.UPDATED };
	return { tender, change: isDeepStrictEqual(tender, saved) ? Change.NONE : Change.REREAD };
}

export function hasSameContent(a: Tender, b: Tender): boolean {
	return isDeepStrictEqual(scoredContent(a), scoredContent(b));
}

/**
 * A tender that was just fetched has no score. Gives it the saved one if that still holds, and
 * otherwise notes that it had one.
 */
function keepScore(fetched: Tender, saved: Tender): Tender {
	if (saved.hadScore) return { ...fetched, hadScore: true };
	if (!saved.score) return fetched;
	return hasSameContent(fetched, saved)
		? { ...fetched, score: saved.score }
		: { ...fetched, hadScore: true };
}
