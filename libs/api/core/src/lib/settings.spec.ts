import { requiredSetting } from './settings';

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
