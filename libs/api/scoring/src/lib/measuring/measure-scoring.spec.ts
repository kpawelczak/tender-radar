import { tenderScore } from '@tender-radar/common/interface/testing';
import { ClaudeScorer, ClaudeSetupError } from '../claude-scorer';
import { measureScoring } from './measure-scoring';
import { labelledNotice } from './testing/labelled-notice';

type Scorer = Pick<ClaudeScorer, 'score'>;

describe('measureScoring', () => {
	it('gives each notice its own score', async () => {
		const river = labelledNotice({ title: 'River' });
		const road = labelledNotice({ title: 'Road' });
		const scorer: Scorer = {
			score: async ({ title }) => tenderScore({ value: title === 'River' ? 90 : 10 }),
		};

		const measurements = await measureScoring([river, road], scorer);

		expect(measurements).toEqual([
			{ notice: river, result: tenderScore({ value: 90 }) },
			{ notice: road, result: tenderScore({ value: 10 }) },
		]);
	});

	it('goes on after an answer that is not valid', async () => {
		const river = labelledNotice({ title: 'River' });
		const road = labelledNotice({ title: 'Road' });
		const scorer: Scorer = {
			score: async ({ title }) => {
				if (title === 'River') throw new Error('The answer is not valid');
				return tenderScore();
			},
		};

		const measurements = await measureScoring([river, road], scorer);

		expect(measurements).toEqual([
			{ notice: river, result: new Error('The answer is not valid') },
			{ notice: road, result: tenderScore() },
		]);
	});

	it('stops at once when the setup is wrong', async () => {
		const score = vi.fn<Scorer['score']>().mockRejectedValue(new ClaudeSetupError('Wrong key'));

		const result = measureScoring([labelledNotice(), labelledNotice()], { score });

		await expect(result).rejects.toThrow('Wrong key');
		expect(score).toHaveBeenCalledTimes(1);
	});
});
