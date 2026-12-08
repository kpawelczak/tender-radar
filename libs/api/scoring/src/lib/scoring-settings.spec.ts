import { readScoringSettings } from './scoring-settings';

describe('readScoringSettings', () => {
	it('reads the model and the limit of calls', () => {
		const settings = readScoringSettings({
			SCORING_MODEL: 'claude-sonnet-5-5',
			SCORING_MAX_CALLS: '50',
		});

		expect(settings).toEqual({ model: 'claude-sonnet-5-5', maxCalls: 50 });
	});

	it.each([
		{ name: 'SCORING_MODEL', environment: { SCORING_MAX_CALLS: '50' } },
		{ name: 'SCORING_MAX_CALLS', environment: { SCORING_MODEL: 'claude-sonnet-5-5' } },
	])('names $name when it is missing', ({ name, environment }) => {
		expect(() => readScoringSettings(environment)).toThrow(name);
	});
});
