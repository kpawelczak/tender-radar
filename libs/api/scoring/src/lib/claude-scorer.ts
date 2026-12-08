import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { ScoredContent, scoredContent } from '@tender-radar/api/core';
import { TenderScore } from '@tender-radar/common/interface';
import { z } from 'zod';
import { MAX_REQUIREMENTS, noticeMessage, SCORING_VERSION, SYSTEM_PROMPT } from './scoring-prompt';

const TIMEOUT_MS = 120_000;
const MAX_RETRIES = 2;
/** Includes what the model thinks before it answers. */
const MAX_OUTPUT_TOKENS = 8_000;

/** The key, the account or the model is wrong, so every other request would fail too. */
const SETUP_ERRORS = [401, 402, 403, 404];

const text = z.string().trim().min(1);
const requirements = z.array(text).max(MAX_REQUIREMENTS);

/** The reason comes first, so the score follows from it. */
const answerSchema = z.object({
	reason: z.object({ pl: text, en: text }),
	requirements: z
		.object({ pl: requirements, en: requirements })
		.refine(({ pl, en }) => pl.length === en.length, 'One language has more requirements'),
	score: z.int().min(0).max(100),
});

const ANSWER_FORMAT = zodOutputFormat(answerSchema);

export class ClaudeSetupError extends Error {}

export interface ClaudeUsage {
	/** Every request that was sent, including retries. */
	calls: number;
	inputTokens: number;
	outputTokens: number;
}

export interface ClaudeScorerOptions {
	apiKey: string;
	model: string;
	http: typeof fetch;
}

export class ClaudeScorer {
	readonly usage: ClaudeUsage = { calls: 0, inputTokens: 0, outputTokens: 0 };
	private readonly client: Anthropic;

	constructor(private readonly options: ClaudeScorerOptions) {
		this.client = new Anthropic({
			apiKey: options.apiKey,
			timeout: TIMEOUT_MS,
			fetch: (url, request) => {
				this.usage.calls++;
				return options.http(url, request);
			},
		});
	}

	/**
	 * Sends at most `maxCalls` requests. Throws when there is no valid answer, and a
	 * `ClaudeSetupError` when there can't be one for any other tender either.
	 */
	async score(tender: ScoredContent, maxCalls: number): Promise<TenderScore> {
		const { score, reason, requirements } = readAnswer(await this.ask(tender, maxCalls));
		return {
			value: score,
			reason,
			requirements,
			model: this.options.model,
			version: SCORING_VERSION,
		};
	}

	private async ask(tender: ScoredContent, maxCalls: number): Promise<Anthropic.Message> {
		try {
			const message = await this.client.messages.create(
				{
					model: this.options.model,
					max_tokens: MAX_OUTPUT_TOKENS,
					system: SYSTEM_PROMPT,
					messages: [{ role: 'user', content: noticeMessage(scoredContent(tender)) }],
					output_config: { effort: 'medium', format: ANSWER_FORMAT },
				},
				{ maxRetries: Math.min(MAX_RETRIES, maxCalls - 1) },
			);
			this.usage.inputTokens += message.usage.input_tokens;
			this.usage.outputTokens += message.usage.output_tokens;
			return message;
		} catch (error) {
			if (error instanceof Anthropic.APIError && SETUP_ERRORS.includes(error.status)) {
				throw new ClaudeSetupError(
					`Claude rejected the API key, the account or the model: ${error.message}`,
					{ cause: error },
				);
			}
			throw error;
		}
	}
}

function readAnswer(message: Anthropic.Message): z.infer<typeof answerSchema> {
	if (message.stop_reason !== 'end_turn') {
		throw new Error(`Claude stopped before the end of the answer: ${message.stop_reason}`);
	}
	const answer = message.content.find((block) => block.type === 'text');
	if (!answer) throw new Error('Claude gave no answer');
	return ANSWER_FORMAT.parse(answer.text);
}
