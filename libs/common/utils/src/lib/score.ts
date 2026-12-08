import { Fit } from '@tender-radar/common/interface';

/** The lowest scores of a good and a possible fit. */
export const GOOD_SCORE = 80;
export const POSSIBLE_SCORE = 40;

export function toFit(score: number): Fit {
	if (score >= GOOD_SCORE) return Fit.GOOD;
	return score >= POSSIBLE_SCORE ? Fit.POSSIBLE : Fit.POOR;
}
