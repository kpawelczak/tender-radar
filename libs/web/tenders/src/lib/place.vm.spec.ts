import { provinces } from './place.vm';

describe('provinces', () => {
	it('names Mazowieckie once for both of its codes', () => {
		const place = { cities: [], regions: ['PL911', 'PL921'] };

		expect(provinces(place)).toEqual(['woj. mazowieckie']);
	});

	it.each(['PL91', 'PL92'])('names Mazowieckie for %s', (region) => {
		expect(provinces({ cities: [], regions: [region] })).toEqual(['woj. mazowieckie']);
	});

	it('leaves out a code that belongs to no province', () => {
		const place = { cities: [], regions: ['PLZZ', 'PL22C'] };

		expect(provinces(place)).toEqual(['woj. śląskie']);
	});
});
