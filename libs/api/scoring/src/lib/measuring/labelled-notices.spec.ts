import { Fit } from '@tender-radar/common/interface';
import { labelledNotices } from './labelled-notices';
import notices from './notices.json';

describe('labelledNotices', () => {
	it('has 10 different notices in each group', () => {
		const labelled = labelledNotices();

		const numbersOf = (fit: Fit) =>
			new Set(labelled.filter((notice) => notice.fit === fit).map((n) => n.publicationNumber));
		expect(Object.values(Fit).map((fit) => numbersOf(fit).size)).toEqual([10, 10, 10]);
	});

	it('uses every saved text', () => {
		const labelled = labelledNotices();

		expect(labelled.map((notice) => notice.publicationNumber).sort()).toEqual(
			notices.map((notice) => notice.publicationNumber).sort(),
		);
	});

	it.each(labelledNotices())(
		'quotes the notice $publicationNumber word for word',
		({ quotes, title, description, lots }) => {
			const texts = [title, description, ...lots.flatMap((lot) => [lot.title, lot.description])];

			const missing = quotes.filter((quote) => !texts.some((text) => text?.includes(quote)));

			expect(quotes).not.toEqual([]);
			expect(missing).toEqual([]);
		},
	);
});
