import { SaveResult } from '@tender-radar/api/core';
import { fakeLogger } from '@tender-radar/api/core/testing';
import { FetchSettings } from './fetch-settings';
import { fetchTenders, FetchTendersDependencies } from './fetch-tenders';
import { TED_NOTICE_FIELDS } from './ted-notice';

type Client = FetchTendersDependencies['client'];
type Storage = FetchTendersDependencies['storage'];

const settings: FetchSettings = { categories: ['7132*'], country: 'POL', lookBackDays: 45 };

function notice(publicationNumber: string): Record<string, unknown> {
	return {
		'procedure-identifier': `procedure-of-${publicationNumber}`,
		'publication-number': publicationNumber,
		'publication-date': '2026-12-04+01:00',
		'title-proc': { pol: 'Projekt kanalizacji' },
		links: { html: { POL: `https://ted.example/${publicationNumber}` } },
	};
}

function clientWith(...pages: unknown[][]): Client {
	return {
		search: async function* () {
			yield* pages;
		},
	};
}

/** Remembers the publication numbers of what it is told to save. */
function fakeStorage(...results: SaveResult[]) {
	const saved: string[] = [];
	return {
		saved,
		save: async (tenders) => {
			saved.push(...tenders.map((tender) => tender.publicationNumber));
			return results.shift() ?? { added: tenders.length, updated: 0, tooLarge: [] };
		},
		saveFetchedAt: vi.fn<Storage['saveFetchedAt']>(async () => undefined),
	} satisfies Storage & { saved: string[] };
}

function now(): Date {
	return new Date('2026-12-08T10:00:00Z');
}

describe('fetchTenders', () => {
	it('searches for calls for bids with the categories, country and days from the settings', async () => {
		const search = vi.fn<Client['search']>(clientWith().search);

		await fetchTenders(
			{ categories: ['7132*', '45232130'], country: 'POL', lookBackDays: 45 },
			{ client: { search }, storage: fakeStorage(), logger: fakeLogger(), now },
		);

		expect(search).toHaveBeenCalledWith(
			'form-type IN (competition) AND place-of-performance IN (POL) AND ' +
				'classification-cpv IN (7132* 45232130) AND publication-date >= today(-45)',
			TED_NOTICE_FIELDS,
		);
	});

	it('saves the tenders of every page', async () => {
		const client = clientWith([notice('1-2026'), notice('2-2026')], [notice('3-2026')]);
		const storage = fakeStorage();

		await fetchTenders(settings, { client, storage, logger: fakeLogger(), now });

		expect(storage.saved).toEqual(['1-2026', '2-2026', '3-2026']);
	});

	it('logs and skips a notice that cannot be mapped, and saves the rest of the page', async () => {
		const broken = { ...notice('2-2026'), 'title-proc': undefined };
		const client = clientWith([notice('1-2026'), broken, notice('3-2026')]);
		const storage = fakeStorage();
		const logger = fakeLogger();

		await fetchTenders(settings, { client, storage, logger, now });

		expect(storage.saved).toEqual(['1-2026', '3-2026']);
		expect(logger.warn).toHaveBeenCalledExactlyOnceWith(
			'Skipped the notice 2-2026:',
			expect.stringContaining('title-proc'),
		);
	});

	it.each([
		{ kind: 'without a number', broken: {} },
		{ kind: 'that is empty', broken: null },
	])('logs and skips a notice $kind', async ({ broken }) => {
		const storage = fakeStorage();
		const logger = fakeLogger();

		await fetchTenders(settings, {
			client: clientWith([broken, notice('1-2026')]),
			storage,
			logger,
			now,
		});

		expect(storage.saved).toEqual(['1-2026']);
		expect(logger.warn).toHaveBeenCalledExactlyOnceWith(
			'Skipped the notice without a number:',
			expect.any(String),
		);
	});

	it('fails when a page cannot be loaded, and keeps the pages before it', async () => {
		const client: Client = {
			search: async function* () {
				yield [notice('1-2026')];
				throw new Error('TED is down');
			},
		};
		const storage = fakeStorage();

		const result = fetchTenders(settings, { client, storage, logger: fakeLogger(), now });

		await expect(result).rejects.toThrow('TED is down');
		expect(storage.saved).toEqual(['1-2026']);
		expect(storage.saveFetchedAt).not.toHaveBeenCalled();
	});

	it('saves when it finished', async () => {
		const storage = fakeStorage();

		await fetchTenders(settings, {
			client: clientWith([notice('1-2026')]),
			storage,
			logger: fakeLogger(),
			now: () => new Date('2026-12-08T10:00:00Z'),
		});

		expect(storage.saveFetchedAt).toHaveBeenCalledExactlyOnceWith(new Date('2026-12-08T10:00:00Z'));
	});

	it('logs a notice that is too large to save, and goes on with the next page', async () => {
		const client = clientWith([notice('1-2026'), notice('2-2026')], [notice('3-2026')]);
		const storage = fakeStorage({ added: 1, updated: 0, tooLarge: ['2-2026'] });
		const logger = fakeLogger();

		await fetchTenders(settings, { client, storage, logger, now });

		expect(logger.warn).toHaveBeenCalledExactlyOnceWith(
			'Skipped the notice 2-2026:',
			'It is too large',
		);
		expect(logger.info).toHaveBeenCalledExactlyOnceWith(
			'Read 3 notices, skipped 1. Added 2 tenders, updated 0.',
		);
	});

	it('reports the notices and tenders of all pages together', async () => {
		const client = clientWith(
			[notice('1-2026'), notice('2-2026'), {}],
			[notice('3-2026'), notice('4-2026'), notice('5-2026')],
		);
		const storage = fakeStorage(
			{ added: 2, updated: 0, tooLarge: [] },
			{ added: 1, updated: 1, tooLarge: [] },
		);
		const logger = fakeLogger();

		await fetchTenders(settings, { client, storage, logger, now });

		expect(logger.info).toHaveBeenCalledExactlyOnceWith(
			'Read 6 notices, skipped 1. Added 3 tenders, updated 1.',
		);
	});
});
