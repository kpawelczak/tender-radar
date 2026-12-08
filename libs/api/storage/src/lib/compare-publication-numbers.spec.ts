import { comparePublicationNumbers } from './compare-publication-numbers';

describe('comparePublicationNumbers', () => {
	it.each([
		{ older: '851975-2026', newer: '851976-2026', reason: 'a higher number in the same year' },
		{ older: '99999-2026', newer: '100000-2026', reason: 'a higher number with more digits' },
		{ older: '851976-2026', newer: '1-2027', reason: 'the first number of the next year' },
	])('puts $newer after $older, because it has $reason', ({ older, newer }) => {
		expect(comparePublicationNumbers(older, newer)).toBeLessThan(0);
		expect(comparePublicationNumbers(newer, older)).toBeGreaterThan(0);
	});

	it('treats the same number as equal', () => {
		expect(comparePublicationNumbers('851976-2026', '851976-2026')).toBe(0);
	});
});
