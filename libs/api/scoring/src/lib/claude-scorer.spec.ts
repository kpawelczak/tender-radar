import { tender } from '@tender-radar/common/interface/testing';
import { ClaudeScorer, ClaudeSetupError } from './claude-scorer';
import { SCORING_VERSION } from './scoring-prompt';

type Http = typeof fetch;

const validAnswer = {
	reason: { pl: 'Sam projekt.', en: 'Design only.' },
	requirements: { pl: ['Pozwolenia', 'Nadzór'], en: ['Permits', 'Supervision'] },
	score: 90,
};

/** An answer as the Claude API sends it. */
function message(answer: unknown, changes: object = {}): Response {
	const text = typeof answer === 'string' ? answer : JSON.stringify(answer);
	return Response.json({
		id: 'msg_1',
		type: 'message',
		role: 'assistant',
		model: 'claude-sonnet-5-5',
		content: [
			{ type: 'thinking', thinking: '', signature: 'signature' },
			{ type: 'text', text },
		],
		stop_reason: 'end_turn',
		usage: { input_tokens: 2000, output_tokens: 500 },
		...changes,
	});
}

/** Asks the SDK to retry without its usual wait. */
function failure(status: number): Response {
	const error = { type: 'error', error: { type: 'some_error', message: 'Something is wrong' } };
	return Response.json(error, { status, headers: { 'retry-after-ms': '1' } });
}

function scorer(http: Http): ClaudeScorer {
	return new ClaudeScorer({ apiKey: 'test-key', model: 'claude-sonnet-5-5', http });
}

describe('ClaudeScorer', () => {
	it('gives the score with its reason, requirements, model and version', async () => {
		const http = vi.fn<Http>(async () => message(validAnswer));

		const score = await scorer(http).score(tender(), 1);

		expect(score).toEqual({
			value: 90,
			reason: { pl: 'Sam projekt.', en: 'Design only.' },
			requirements: { pl: ['Pozwolenia', 'Nadzór'], en: ['Permits', 'Supervision'] },
			model: 'claude-sonnet-5-5',
			version: SCORING_VERSION,
		});
	});

	it('sends the notice to the chosen model, with the key', async () => {
		const http = vi.fn<Http>(async () => message(validAnswer));

		await scorer(http).score(tender({ title: 'Projekt wału' }), 1);

		const request = http.mock.calls[0][1];
		expect(new Headers(request?.headers).get('authorization')).toBe('Bearer test-key');
		expect(JSON.parse(String(request?.body))).toMatchObject({
			model: 'claude-sonnet-5-5',
			messages: [{ role: 'user', content: expect.stringContaining('Projekt wału') }],
		});
	});

	it('accepts a notice without any requirements', async () => {
		const http = vi.fn<Http>(async () =>
			message({ ...validAnswer, requirements: { pl: [], en: [] } }),
		);

		const score = await scorer(http).score(tender(), 1);

		expect(score.requirements).toEqual({ pl: [], en: [] });
	});

	describe('when the answer is not valid', () => {
		it.each([
			{ problem: 'has no Polish reason', change: { reason: { en: 'Design only.' } } },
			{ problem: 'has an empty English reason', change: { reason: { pl: 'Projekt.', en: ' ' } } },
			{ problem: 'has no English requirements', change: { requirements: { pl: ['Nadzór'] } } },
			{
				problem: 'has fewer requirements in one language',
				change: { requirements: { pl: ['Pozwolenia', 'Nadzór'], en: ['Permits'] } },
			},
			{
				problem: 'has more than 5 requirements',
				change: { requirements: { pl: [...'123456'], en: [...'123456'] } },
			},
			{ problem: 'has a score above 100', change: { score: 101 } },
			{ problem: 'has a score below 0', change: { score: -1 } },
			{ problem: 'has a score that is not whole', change: { score: 54.5 } },
			{ problem: 'has no score', change: { score: undefined } },
		])('fails when it $problem', async ({ change }) => {
			const http = vi.fn<Http>(async () => message({ ...validAnswer, ...change }));

			const result = scorer(http).score(tender(), 1);

			await expect(result).rejects.toThrow('Failed to parse structured output');
		});

		it('fails when it is not JSON', async () => {
			const http = vi.fn<Http>(async () => message('I cannot rate this.'));

			const result = scorer(http).score(tender(), 1);

			await expect(result).rejects.toThrow('Failed to parse structured output');
		});

		it.each(['refusal', 'max_tokens'])('fails when Claude stops because of %s', async (reason) => {
			const http = vi.fn<Http>(async () => message(validAnswer, { stop_reason: reason }));

			const result = scorer(http).score(tender(), 1);

			await expect(result).rejects.toThrow(reason);
		});

		it('fails when there is no text', async () => {
			const http = vi.fn<Http>(async () => message(validAnswer, { content: [] }));

			const result = scorer(http).score(tender(), 1);

			await expect(result).rejects.toThrow('Claude gave no answer');
		});
	});

	describe('when a request fails', () => {
		it.each([429, 500, 529])('tries again after a %i answer', async (status) => {
			const http = vi
				.fn<Http>()
				.mockResolvedValueOnce(failure(status))
				.mockResolvedValueOnce(message(validAnswer));

			const score = await scorer(http).score(tender(), 10);

			expect(score.value).toBe(90);
			expect(http).toHaveBeenCalledTimes(2);
		});

		it.each([1, 2])('sends no more than %i requests when that is the limit', async (limit) => {
			const http = vi.fn<Http>(async () => failure(529));

			const result = scorer(http).score(tender(), limit);

			await expect(result).rejects.toThrow('Something is wrong');
			expect(http).toHaveBeenCalledTimes(limit);
		});

		it.each([401, 402, 403, 404])(
			'says that the setup is wrong after a %i answer, without trying again',
			async (status) => {
				const http = vi.fn<Http>(async () => failure(status));

				const result = scorer(http).score(tender(), 10);

				await expect(result).rejects.toThrow(ClaudeSetupError);
				expect(http).toHaveBeenCalledTimes(1);
			},
		);

		it('does not blame the setup when only this request is wrong', async () => {
			const http = vi.fn<Http>(async () => failure(400));

			const result = scorer(http).score(tender(), 10);

			await expect(result).rejects.not.toBeInstanceOf(ClaudeSetupError);
		});
	});

	it('counts every request, and the tokens of answers that are not valid too', async () => {
		const http = vi
			.fn<Http>()
			.mockResolvedValueOnce(failure(529))
			.mockResolvedValueOnce(message(validAnswer))
			.mockResolvedValueOnce(message('I cannot rate this.'));
		const claude = scorer(http);

		await claude.score(tender(), 10);
		await claude.score(tender(), 10).catch(() => null);

		expect(claude.usage).toEqual({ calls: 3, inputTokens: 4000, outputTokens: 1000 });
	});
});
