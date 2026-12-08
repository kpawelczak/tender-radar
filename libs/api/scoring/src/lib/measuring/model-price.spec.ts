import { costOf, modelPrice } from './model-price';

describe('modelPrice', () => {
	it('knows the models that are compared', () => {
		const models = ['claude-haiku-5-5', 'claude-sonnet-5-5', 'claude-opus-5-5'];

		const prices = models.map((model) => modelPrice(model).input);

		expect(prices).toEqual([0.1, 2, 4]);
	});

	it('names a model without a price, before anything is paid', () => {
		expect(() => modelPrice('claude-unknown')).toThrow('claude-unknown');
	});
});

describe('costOf', () => {
	it('adds up the input and the output', () => {
		const usage = { calls: 30, inputTokens: 2_000_000, outputTokens: 500_000 };

		const cost = costOf(usage, { input: 2, output: 10 });

		expect(cost).toBe(9);
	});
});
