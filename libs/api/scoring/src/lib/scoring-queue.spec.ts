import { tender, tenderScore } from '@tender-radar/common/interface/testing';
import { PolishTime } from '@tender-radar/common/utils';
import { SCORING_VERSION } from './scoring-prompt';
import { scoringQueue } from './scoring-queue';

const MODEL = 'claude-sonnet-5-5';
const NOW: PolishTime = { date: '2026-12-08', time: '10:00:00' };

const current = tenderScore({ model: MODEL, version: SCORING_VERSION });
const fromOlderVersion = tenderScore({ model: MODEL, version: SCORING_VERSION - 1 });
const fromOtherModel = tenderScore({ model: 'claude-haiku-5-5', version: SCORING_VERSION });

describe('scoringQueue', () => {
	it('has only open tenders', () => {
		const tenders = [
			tender({ id: 'closed', deadline: { date: '2026-12-08', time: '09:59:59' } }),
			tender({ id: 'closes-today', deadline: { date: '2026-12-08', time: '10:00:01' } }),
			tender({ id: 'no-deadline', deadline: null }),
		];

		const queue = scoringQueue(tenders, MODEL, NOW);

		expect(queue.map(({ id }) => id)).toEqual(['closes-today', 'no-deadline']);
	});

	it('leaves out a tender with a score from the current model and version', () => {
		const tenders = [
			tender({ id: 'current', score: current }),
			tender({ id: 'older-version', score: fromOlderVersion }),
			tender({ id: 'other-model', score: fromOtherModel }),
		];

		const queue = scoringQueue(tenders, MODEL, NOW);

		expect(queue.map(({ id }) => id)).toEqual(['older-version', 'other-model']);
	});

	it('puts the tenders without a score first, and the newest first in both groups', () => {
		const tenders = [
			tender({ id: 'scored-old', publishedOn: '2026-11-02', score: fromOlderVersion }),
			tender({ id: 'scored-new', publishedOn: '2026-12-07', score: fromOlderVersion }),
			tender({ id: 'not-scored-old', publishedOn: '2026-11-01' }),
			tender({ id: 'not-scored-new', publishedOn: '2026-12-06' }),
		];

		const queue = scoringQueue(tenders, MODEL, NOW);

		expect(queue.map(({ id }) => id)).toEqual([
			'not-scored-new',
			'not-scored-old',
			'scored-new',
			'scored-old',
		]);
	});
});
