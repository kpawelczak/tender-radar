import { Environment } from '@tender-radar/api/core';
import { readFetchSettings } from './fetch-settings';

function environment(changes: Environment = {}): Environment {
	return {
		TED_CATEGORIES: '7132*',
		TED_COUNTRY: 'POL',
		TED_LOOK_BACK_DAYS: '45',
		...changes,
	};
}

describe('readFetchSettings', () => {
	it('reads full codes and codes that end with *, with or without spaces around them', () => {
		const settings = readFetchSettings(
			environment({ TED_CATEGORIES: ' 7132*,45232130 , 90* ', TED_COUNTRY: 'POL' }),
		);

		expect(settings).toEqual({
			categories: ['7132*', '45232130', '90*'],
			country: 'POL',
			lookBackDays: 45,
		});
	});

	it.each(['TED_CATEGORIES', 'TED_COUNTRY', 'TED_LOOK_BACK_DAYS'])(
		'names %s when it is missing',
		(name) => {
			expect(() => readFetchSettings(environment({ [name]: undefined }))).toThrow(name);
		},
	);

	it.each([
		{ problem: 'is too short to be full', code: '7132' },
		{ problem: 'is too long', code: '713200001' },
		{ problem: 'has only one digit before the *', code: '7*' },
		{ problem: 'has a * after a full code', code: '71320000*' },
		{ problem: 'is not a number', code: 'sewage' },
		{ problem: 'is empty', code: '' },
	])('names the setting and the code when a code $problem', ({ code }) => {
		const categories = `45232130,${code}`;

		expect(() => readFetchSettings(environment({ TED_CATEGORIES: categories }))).toThrow(
			`TED_CATEGORIES has a wrong code: "${code}"`,
		);
	});

	it('accepts a single day', () => {
		const settings = readFetchSettings(environment({ TED_LOOK_BACK_DAYS: '1' }));

		expect(settings.lookBackDays).toBe(1);
	});

	it.each(['0', '-1', '1.5', 'many'])('names the setting when the number of days is %s', (days) => {
		expect(() => readFetchSettings(environment({ TED_LOOK_BACK_DAYS: days }))).toThrow(
			'TED_LOOK_BACK_DAYS must be a whole number of days',
		);
	});
});
