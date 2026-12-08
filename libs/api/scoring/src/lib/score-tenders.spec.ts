import { fakeLogger } from '@tender-radar/api/core/testing';
import { Tender, TenderScore } from '@tender-radar/common/interface';
import { tender, tenderScore } from '@tender-radar/common/interface/testing';
import { ClaudeSetupError } from './claude-scorer';
import { scoreTenders, ScoreTendersDependencies } from './score-tenders';

type Scorer = ScoreTendersDependencies['scorer'];
type Storage = ScoreTendersDependencies['storage'];

const now = { date: '2026-12-08', time: '10:00:00' };

function settings(maxCalls: number) {
	return { model: 'claude-sonnet-5-5', maxCalls };
}

/** The newest one is scored first. */
function tenders(...ids: string[]): Tender[] {
	return ids.map((id, index) =>
		tender({
			id,
			title: id,
			publicationNumber: `${id}-2026`,
			publishedOn: `2026-12-0${9 - index}`,
		}),
	);
}

/** Uses one call and 100 tokens for each tender, unless `callsFor` says otherwise. */
function fakeScorer(
	answer: (id: string) => TenderScore = () => tenderScore(),
	callsFor: (id: string) => number = () => 1,
): Scorer {
	const usage = { calls: 0, inputTokens: 0, outputTokens: 0 };
	return {
		usage,
		score: async ({ title: id }, maxCalls) => {
			usage.calls += Math.min(callsFor(id), maxCalls);
			usage.inputTokens += 100;
			usage.outputTokens += 10;
			return answer(id);
		},
	};
}

function fakeStorage(saved: Tender[]): Storage & { scores: Map<string, TenderScore> } {
	const scores = new Map<string, TenderScore>();
	return {
		scores,
		list: async () => saved,
		get: async (id) => saved.find((tender) => tender.id === id) ?? null,
		saveScore: async ({ id }, score) => {
			scores.set(id, score);
			return true;
		},
	};
}

describe('scoreTenders', () => {
	it('saves the score of each tender', async () => {
		const storage = fakeStorage(tenders('1', '2'));
		const scorer = fakeScorer((id) => tenderScore({ value: id === '1' ? 90 : 20 }));

		await scoreTenders(settings(50), { scorer, storage, logger: fakeLogger(), now });

		expect([...storage.scores]).toEqual([
			['1', tenderScore({ value: 90 })],
			['2', tenderScore({ value: 20 })],
		]);
	});

	it('stops at the limit of calls, with retries included', async () => {
		const storage = fakeStorage(tenders('1', '2', '3', '4'));
		const scorer = fakeScorer(undefined, (id) => (id === '1' ? 2 : 1));

		await scoreTenders(settings(3), { scorer, storage, logger: fakeLogger(), now });

		expect([...storage.scores.keys()]).toEqual(['1', '2']);
		expect(scorer.usage.calls).toBe(3);
	});

	it('leaves a tender only the calls that remain', async () => {
		const storage = fakeStorage(tenders('1', '2'));
		const scorer = fakeScorer();
		const score = vi.spyOn(scorer, 'score');

		await scoreTenders(settings(5), { scorer, storage, logger: fakeLogger(), now });

		expect(score.mock.calls.map(([, maxCalls]) => maxCalls)).toEqual([5, 4]);
	});

	it('logs a tender that could not be scored, and goes on with the next one', async () => {
		const storage = fakeStorage(tenders('1', '2'));
		const scorer = fakeScorer((id) => {
			if (id === '1') throw new Error('The answer is not valid');
			return tenderScore();
		});
		const logger = fakeLogger();

		await scoreTenders(settings(50), { scorer, storage, logger, now });

		expect([...storage.scores.keys()]).toEqual(['2']);
		expect(logger.warn).toHaveBeenCalledExactlyOnceWith(
			'Could not score the notice 1-2026:',
			'The answer is not valid',
		);
	});

	it('stops at once when the setup is wrong', async () => {
		const storage = fakeStorage(tenders('1', '2'));
		const scorer = fakeScorer(() => {
			throw new ClaudeSetupError('Claude rejected the API key');
		});

		const result = scoreTenders(settings(50), { scorer, storage, logger: fakeLogger(), now });

		await expect(result).rejects.toThrow('Claude rejected the API key');
		expect(scorer.usage.calls).toBe(1);
	});

	it('stops when a score cannot be saved, because the next ones would be lost too', async () => {
		const storage = fakeStorage(tenders('1', '2'));
		storage.saveScore = () => Promise.reject(new Error('The disk is full'));
		const scorer = fakeScorer();

		const result = scoreTenders(settings(50), { scorer, storage, logger: fakeLogger(), now });

		await expect(result).rejects.toThrow('The disk is full');
		expect(scorer.usage.calls).toBe(1);
	});

	it('counts a score as failed when the tender changed in the meantime, and goes on', async () => {
		const storage = fakeStorage(tenders('1', '2'));
		storage.saveScore = async ({ id }) => id !== '1';
		const logger = fakeLogger();

		await scoreTenders(settings(50), { scorer: fakeScorer(), storage, logger, now });

		expect(logger.warn).toHaveBeenCalledExactlyOnceWith(
			'The notice 1-2026 changed while it was being scored',
		);
		expect(logger.info).toHaveBeenCalledExactlyOnceWith(
			expect.stringMatching(/^Scored 1 tenders: .* Failed 1. 1 are left/),
		);
	});

	it('reports what was scored, what is left, and what it used', async () => {
		const storage = fakeStorage(tenders('1', '2', '3', '4'));
		const scorer = fakeScorer((id) => {
			if (id === '2') throw new Error('The answer is not valid');
			return tenderScore();
		});
		const logger = fakeLogger();

		await scoreTenders(settings(3), { scorer, storage, logger, now });

		expect(logger.info).toHaveBeenCalledExactlyOnceWith(
			'Scored 2 tenders: 2 new, 0 with changed content, 0 after a change of version or model. ' +
				'Failed 1. 2 are left for the next run. ' +
				'Used 3 calls, 300 input and 30 output tokens.',
		);
	});

	it('reports why the tenders were scored', async () => {
		const olderScore = tenderScore({ version: 0 });
		const otherModel = tenderScore({ model: 'claude-haiku-5-5' });
		const storage = fakeStorage([
			tender({ id: 'new' }),
			tender({ id: 'changed-1', hadScore: true }),
			tender({ id: 'changed-2', hadScore: true }),
			tender({ id: 'older-version-1', score: olderScore }),
			tender({ id: 'older-version-2', score: olderScore }),
			tender({ id: 'other-model', score: otherModel }),
		]);
		const logger = fakeLogger();

		await scoreTenders(settings(50), { scorer: fakeScorer(), storage, logger, now });

		expect(logger.info).toHaveBeenCalledExactlyOnceWith(
			expect.stringContaining(
				'Scored 6 tenders: 1 new, 2 with changed content, 3 after a change of version or model.',
			),
		);
	});

	it('reports what it used even when it stops early', async () => {
		const storage = fakeStorage(tenders('1', '2', '3'));
		const scorer = fakeScorer((id) => {
			if (id === '2') throw new ClaudeSetupError('The account has no credit');
			return tenderScore();
		});
		const logger = fakeLogger();

		const result = scoreTenders(settings(50), { scorer, storage, logger, now });

		await expect(result).rejects.toThrow('The account has no credit');
		expect(logger.info).toHaveBeenCalledExactlyOnceWith(
			expect.stringMatching(/^Scored 1 tenders: .* 2 are left .* Used 2 calls, 200 input/),
		);
	});
});
