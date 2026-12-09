import { TenderStorage } from '@tender-radar/api/core';
import { Tender } from '@tender-radar/common/interface';
import { PolishTime } from '@tender-radar/common/utils';
import { ClaudeScorer, ClaudeSetupError } from './claude-scorer';
import { scoringQueue } from './scoring-queue';
import { ScoringSettings } from './scoring-settings';

/** Why a tender needs a score. */
enum Cause {
	NEW = 'new',
	CONTENT_CHANGED = 'contentChanged',
	VERSION_OR_MODEL_CHANGED = 'versionOrModelChanged',
}

export interface ScoreTendersDependencies {
	scorer: Pick<ClaudeScorer, 'score' | 'usage'>;
	storage: Pick<TenderStorage, 'list' | 'get' | 'saveScore'>;
	logger: Pick<Console, 'info' | 'warn'>;
	now: PolishTime;
}

/**
 * Saves each score right away, so a run that is interrupted keeps what it already paid for. Logs
 * what it used even when it stops early. Throws when every score failed, such as after the credit
 * ran out, so the run counts as failed and sends an alert.
 */
export async function scoreTenders(
	{ model, maxCalls }: ScoringSettings,
	{ scorer, storage, logger, now }: ScoreTendersDependencies,
): Promise<void> {
	const queue = scoringQueue(await storage.list(now.date), model, now);
	const { usage } = scorer;
	const scored: Record<Cause, number> = {
		[Cause.NEW]: 0,
		[Cause.CONTENT_CHANGED]: 0,
		[Cause.VERSION_OR_MODEL_CHANGED]: 0,
	};
	const total = () => Object.values(scored).reduce((sum, count) => sum + count);
	let failed = 0;

	try {
		for (const { id } of queue) {
			if (usage.calls >= maxCalls) break;
			const tender = await storage.get(id);
			if (!tender) continue;

			const score = await scorer.score(tender, maxCalls - usage.calls).catch((error: Error) => {
				if (error instanceof ClaudeSetupError) throw error;
				logger.warn(`Could not score the notice ${tender.publicationNumber}:`, error.message);
			});
			if (!score) {
				failed++;
			} else if (await storage.saveScore(tender, score)) {
				scored[causeOf(tender)]++;
			} else {
				failed++;
				logger.warn(`The notice ${tender.publicationNumber} changed while it was being scored`);
			}
		}
	} finally {
		logger.info(
			`Scored ${total()} tenders: ${scored[Cause.NEW]} new, ${scored[Cause.CONTENT_CHANGED]} with changed content, ` +
				`${scored[Cause.VERSION_OR_MODEL_CHANGED]} after a change of version or model. ` +
				`Failed ${failed}. ${queue.length - total()} are left for the next run. ` +
				`Used ${usage.calls} calls, ${usage.inputTokens} input and ${usage.outputTokens} output tokens.`,
		);
	}

	if (failed > 0 && total() === 0) {
		throw new Error(`Every score in the run failed: ${failed} tenders. The log says why`);
	}
}

function causeOf({ score, hadScore }: Tender): Cause {
	if (score) return Cause.VERSION_OR_MODEL_CHANGED;
	return hadScore ? Cause.CONTENT_CHANGED : Cause.NEW;
}
