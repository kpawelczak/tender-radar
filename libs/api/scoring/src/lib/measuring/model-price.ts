import { ClaudeUsage } from '../claude-scorer';

export interface ModelPrice {
	/** Dollars per million tokens. */
	input: number;
	output: number;
}

/** From December 2026, for prompts of up to 100,000 tokens. Notices are much shorter. */
const PRICES = new Map<string, ModelPrice>([
	['claude-haiku-5-5', { input: 0.1, output: 0.5 }],
	['claude-sonnet-5-5', { input: 2, output: 10 }],
	['claude-opus-5-5', { input: 4, output: 20 }],
]);

export function modelPrice(model: string): ModelPrice {
	const price = PRICES.get(model);
	if (!price) throw new Error(`Add the price of ${model} to model-price.ts first`);
	return price;
}

/** In dollars. */
export function costOf(usage: ClaudeUsage, price: ModelPrice): number {
	return (usage.inputTokens * price.input + usage.outputTokens * price.output) / 1_000_000;
}
