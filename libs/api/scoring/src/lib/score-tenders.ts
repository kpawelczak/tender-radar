import { TenderStorage } from '@tender-radar/api/core';
import { Tender } from '@tender-radar/common/interface';
import { PolishTime } from '@tender-radar/common/utils';
import { ClaudeScorer, ClaudeSetupError } from './claude-scorer';
import { scoringQueue } from './scoring-queue';
import { ScoringSettings } from './scoring-settings';

/** Why a tender needs a score. */
enum Cause {
	New = 'new',
	ContentChanged = 'contentChanged',
	VersionOrModelChanged = 'versionOrModelChanged',
}

export interface ScoreTendersDependencies {
	scorer: Pick<ClaudeScorer, 'score' | 'usage'>;
	storage: Pick<TenderStorage, 'list' | 'saveScore'>;
	logger: Pick<Console, 'info' | 'warn'>;
	now: PolishTime;
}

/**
 * Saves each score right away, so a run that is interrupted keeps what it already paid for. Logs
 * what it used even when it stops early.
 */
export async function scoreTenders(
	{ model, maxCalls }: ScoringSettings,
	{ scorer, storage, logger, now }: ScoreTendersDependencies,
): Promise<void> {
	const queue = scoringQueue(await storage.list(), model, now);
	const { usage } = scorer;
	const scored: Record<Cause, number> = {
		[Cause.New]: 0,
		[Cause.ContentChanged]: 0,
		[Cause.VersionOrModelChanged]: 0,
	};
	let failed = 0;

	try {
		for (const tender of queue) {
			if (usage.calls >= maxCalls) break;

			const score = await scorer.score(tender, maxCalls - usage.calls).catch((error: Error) => {
				if (error instanceof ClaudeSetupError) throw error;
				logger.warn(`Could not score the notice ${tender.publicationNumber}:`, error.message);
			});
			if (score) {
				await storage.saveScore(tender.id, score);
				scored[causeOf(tender)]++;
			} else {
				failed++;
			}
		}
	} finally {
		const total = scored.new + scored.contentChanged + scored.versionOrModelChanged;
		logger.info(
			`Scored ${total} tenders: ${scored.new} new, ${scored.contentChanged} with changed content, ` +
				`${scored.versionOrModelChanged} after a change of version or model. ` +
				`Failed ${failed}. ${queue.length - total} are left for the next run. ` +
				`Used ${usage.calls} calls, ${usage.inputTokens} input and ${usage.outputTokens} output tokens.`,
		);
	}
}

function causeOf({ score, hadScore }: Tender): Cause {
	if (score) return Cause.VersionOrModelChanged;
	return hadScore ? Cause.ContentChanged : Cause.New;
}
