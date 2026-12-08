import { requiredCount, requiredSetting } from './settings';

describe('requiredSetting', () => {
	it('gives the value without the spaces around it', () => {
		const value = requiredSetting({ TED_COUNTRY: ' POL ' }, 'TED_COUNTRY');

		expect(value).toBe('POL');
	});

	it.each([
		{ problem: 'missing', environment: {} },
		{ problem: 'empty', environment: { TED_COUNTRY: '' } },
		{ problem: 'only spaces', environment: { TED_COUNTRY: '  ' } },
	])('names the setting when it is $problem', ({ environment }) => {
		expect(() => requiredSetting(environment, 'TED_COUNTRY')).toThrow(
			'The setting TED_COUNTRY is missing',
		);
	});
});

describe('requiredCount', () => {
	it.each([
		{ text: '1', count: 1 },
		{ text: ' 45 ', count: 45 },
	])('reads "$text" as a number', ({ text, count }) => {
		expect(requiredCount({ TED_LOOK_BACK_DAYS: text }, 'TED_LOOK_BACK_DAYS')).toBe(count);
	});

	it.each(['0', '-1', '1.5', 'many'])('names the setting when it is %s', (text) => {
		expect(() => requiredCount({ TED_LOOK_BACK_DAYS: text }, 'TED_LOOK_BACK_DAYS')).toThrow(
			'The setting TED_LOOK_BACK_DAYS must be a whole number, 1 or more',
		);
	});

	it('names the setting when it is missing', () => {
		expect(() => requiredCount({}, 'TED_LOOK_BACK_DAYS')).toThrow(
			'The setting TED_LOOK_BACK_DAYS is missing',
		);
	});
});
