import { mapNotice } from './map-notice';
import searchResponse from './samples/search-response.json';

type Notice = Record<string, unknown>;

function sample(publicationNumber: string): Notice {
	const notice = searchResponse.notices.find(
		(candidate) => candidate['publication-number'] === publicationNumber,
	);
	if (!notice) throw new Error(`No sample notice ${publicationNumber}`);
	return notice;
}

function without(notice: Notice, ...fields: string[]): Notice {
	return Object.fromEntries(Object.entries(notice).filter(([field]) => !fields.includes(field)));
}

describe('mapNotice', () => {
	it('maps every field of a notice', () => {
		const notice = sample('845930-2026');

		const tender = mapNotice(notice);

		expect(tender).toEqual({
			id: '181f7a43-477a-4cb8-9937-2d48cffc16fe',
			publicationNumber: '845930-2026',
			publishedOn: '2026-12-04',
			link: 'https://ted.europa.eu/pl/notice/-/detail/845930-2026',
			title: 'Opracowanie dokumentacji na budowę centrum symulatorów w m. Latkowo z. 11931',
			buyers: ['Rejonowy Zarząd Infrastruktury w Bydgoszczy'],
			description: 'Opracowanie dokumentacji na budowę centrum symulatorów w m. Latkowo z. 11931',
			categories: ['71300000'],
			lots: [
				{
					title: 'Opracowanie dokumentacji na budowę centrum symulatorów w m. Latkowo z. 11931',
					description:
						'Opracowanie dokumentacji na budowę centrum symulatorów w m. Latkowo z. 11931',
				},
			],
			deadline: { date: '2027-01-11', time: '10:05:00' },
			place: { cities: ['Latkowo'], regions: ['PL712'] },
		});
	});

	it('gives a correction the same ID as the notice it corrects', () => {
		const original = mapNotice(sample('776018-2026'));
		const correction = mapNotice(sample('843521-2026'));

		expect(correction.id).toBe(original.id);
		expect(correction.publicationNumber).not.toBe(original.publicationNumber);
		expect(correction.deadline).not.toEqual(original.deadline);
	});

	it('keeps the title and the description of each lot together', () => {
		const tender = mapNotice(sample('850061-2026'));

		expect(tender.lots).toEqual([
			{
				title: expect.stringMatching(/^Część 1: .* jaskinie i nietoperze$/),
				description: expect.stringContaining('jaskinie i nietoperze'),
			},
			{
				title: expect.stringMatching(/^Część 2: .* siedliska przyrodnicze i mszaki$/),
				description: expect.stringContaining('siedliska przyrodnicze i mszaki'),
			},
		]);
	});

	it('lists each category once, with the main one first', () => {
		const notice = {
			...sample('850061-2026'),
			'main-classification-proc': ['90711500'],
			'classification-cpv': ['90710000', '90711500', '90710000'],
		};

		const tender = mapNotice(notice);

		expect(tender.categories).toEqual(['90711500', '90710000']);
	});

	it('removes the spaces around a text', () => {
		const notice = { ...sample('845930-2026'), 'place-of-performance-city-lot': ['Ruda Śląska '] };

		const tender = mapNotice(notice);

		expect(tender.place.cities).toEqual(['Ruda Śląska']);
	});

	it('uses the language of the notice when it is not in Polish', () => {
		const tender = mapNotice(sample('688188-2026'));

		expect(tender.title).toBe(
			'Supplementary notice to notice 485884-2022 Tender for Bird Monitoring System BAL02',
		);
		expect(tender.buyers).toEqual(['Elektrownia Wiatrowa Baltica - 2 SP. Z o.o.']);
	});

	describe('when it reads the deadline', () => {
		it('keeps the time as written when the offset is wrong for the season', () => {
			const notice = {
				...sample('776018-2026'),
				'deadline-receipt-tender-date-lot': ['2026-12-10+02:00'],
				'deadline-receipt-tender-time-lot': ['10:00:00+02:00'],
			};

			const tender = mapNotice(notice);

			expect(tender.deadline).toEqual({ date: '2026-12-10', time: '10:00:00' });
		});

		it('uses the earliest one when the lots have different ones', () => {
			const notice = {
				...sample('850061-2026'),
				'deadline-receipt-tender-date-lot': [
					'2027-01-09+01:00',
					'2027-01-08+01:00',
					'2027-01-08+01:00',
				],
				'deadline-receipt-tender-time-lot': ['08:00:00+01:00', '12:00:00+01:00', '09:30:00+01:00'],
			};

			const tender = mapNotice(notice);

			expect(tender.deadline).toEqual({ date: '2027-01-08', time: '09:30:00' });
		});

		it('prefers the one for bids to the one for requests to participate', () => {
			const notice = {
				...sample('845930-2026'),
				'deadline-receipt-request-date-lot': ['2027-01-11+01:00'],
				'deadline-receipt-request-time-lot': ['10:05:00+01:00'],
				'deadline-receipt-tender-date-lot': ['2027-02-01+01:00'],
				'deadline-receipt-tender-time-lot': ['12:00:00+01:00'],
			};

			const tender = mapNotice(notice);

			expect(tender.deadline).toEqual({ date: '2027-02-01', time: '12:00:00' });
		});

		it('keeps the date when there is no time', () => {
			const notice = without(sample('845930-2026'), 'deadline-receipt-request-time-lot');

			const tender = mapNotice(notice);

			expect(tender.deadline).toEqual({ date: '2027-01-11', time: null });
		});

		it('leaves it empty when the notice has none', () => {
			const tender = mapNotice(sample('688188-2026'));

			expect(tender.deadline).toBeNull();
		});
	});

	describe('when fields are missing', () => {
		it('maps a notice that has only what every tender needs', () => {
			const { links, ...fields } = sample('845930-2026');
			const notice = {
				links,
				'procedure-identifier': fields['procedure-identifier'],
				'publication-number': fields['publication-number'],
				'publication-date': fields['publication-date'],
				'title-proc': fields['title-proc'],
			};

			const tender = mapNotice(notice);

			expect(tender).toMatchObject({
				publicationNumber: '845930-2026',
				buyers: [],
				description: null,
				categories: [],
				lots: [],
				deadline: null,
				place: { cities: [], regions: [] },
			});
		});

		it.each([
			'procedure-identifier',
			'publication-number',
			'publication-date',
			'title-proc',
			'links',
		])('rejects a notice without %s, and names the field', (field) => {
			const notice = without(sample('845930-2026'), field);

			expect(() => mapNotice(notice)).toThrow(field);
		});

		it('rejects a notice whose lot descriptions do not match the lot titles', () => {
			const notice = { ...sample('850061-2026'), 'description-lot': { pol: ['Only one'] } };

			expect(() => mapNotice(notice)).toThrow('2 lot titles, but 1 lot descriptions');
		});
	});
});
