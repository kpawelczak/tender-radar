import { isDeepStrictEqual } from 'node:util';
import { scoredContent } from '@tender-radar/api/core';
import { Tender } from '@tender-radar/common/interface';

/**
 * A tender that was just fetched has no score. Gives it the saved one if that still holds, and
 * otherwise notes that it had one.
 */
export function keepScore(fetched: Tender, saved: Tender | undefined): Tender {
	if (saved?.hadScore) return { ...fetched, hadScore: true };
	if (!saved?.score) return fetched;
	const isSame = isDeepStrictEqual(scoredContent(fetched), scoredContent(saved));
	return isSame ? { ...fetched, score: saved.score } : { ...fetched, hadScore: true };
}
