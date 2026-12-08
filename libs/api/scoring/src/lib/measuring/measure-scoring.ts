import { TenderScore } from '@tender-radar/common/interface';
import { ClaudeScorer, ClaudeSetupError } from '../claude-scorer';
import { LabelledNotice } from './labelled-notices';

const MAX_CALLS_PER_NOTICE = 3;

export interface Measurement {
	notice: LabelledNotice;
	/** An error when Claude gave no valid answer. */
	result: TenderScore | Error;
}

export async function measureScoring(
	notices: readonly LabelledNotice[],
	scorer: Pick<ClaudeScorer, 'score'>,
): Promise<Measurement[]> {
	const measurements: Measurement[] = [];
	for (const notice of notices) {
		const result = await scorer.score(notice, MAX_CALLS_PER_NOTICE).catch((error: Error) => {
			if (error instanceof ClaudeSetupError) throw error;
			return error;
		});
		measurements.push({ notice, result });
	}
	return measurements;
}
