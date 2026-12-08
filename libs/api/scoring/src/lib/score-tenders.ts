import { TenderStorage } from '@tender-radar/api/core';
import { PolishTime } from '@tender-radar/common/utils';
import { ClaudeScorer, ClaudeSetupError } from './claude-scorer';
import { scoringQueue } from './scoring-queue';
import { ScoringSettings } from './scoring-settings';

export interface ScoreTendersDependencies {
	scorer: Pick<ClaudeScorer, 'score' | 'usage'>;
	storage: Pick<TenderStorage, 'list' | 'saveScore'>;
	logger: Pick<Console, 'info' | 'warn'>;
	now: PolishTime;
}

/** Saves each score right away, so a run that is interrupted keeps what it already paid for. */
export async function scoreTenders(
	{ model, maxCalls }: ScoringSettings,
	{ scorer, storage, logger, now }: ScoreTendersDependencies,
): Promise<void> {
	const queue = scoringQueue(await storage.list(), model, now);
	const { usage } = scorer;
	let scored = 0;
	let failed = 0;

	for (const tender of queue) {
		if (usage.calls >= maxCalls) break;

		const score = await scorer.score(tender, maxCalls - usage.calls).catch((error: Error) => {
			if (error instanceof ClaudeSetupError) throw error;
			logger.warn(`Could not score the notice ${tender.publicationNumber}:`, error.message);
		});
		if (score) {
			await storage.saveScore(tender.id, score);
			scored++;
		} else {
			failed++;
		}
	}

	logger.info(
		`Scored ${scored} tenders, failed ${failed}. ${queue.length - scored} are left for the next run. ` +
			`Used ${usage.calls} calls, ${usage.inputTokens} input and ${usage.outputTokens} output tokens.`,
	);
}
