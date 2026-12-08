import { TenderStorage } from '@tender-radar/api/core';
import { Tender } from '@tender-radar/common/interface';

export interface StorageUnderTest {
	storage: TenderStorage;
	/** Reads what was saved, in any order. */
	readSaved: () => Promise<Tender[]>;
}

export function tender(changes: Partial<Tender> = {}): Tender {
	return {
		id: 'procedure-1',
		publicationNumber: '100-2026',
		publishedOn: '2026-12-04',
		link: 'https://ted.example/100-2026',
		title: 'Projekt kanalizacji',
		buyers: ['Gmina Pszczyna'],
		description: null,
		categories: ['71322000'],
		lots: [],
		deadline: { date: '2027-01-11', time: '10:00:00' },
		place: { cities: ['Pszczyna'], regions: ['PL22C'] },
		...changes,
	};
}

/** The tests that every `TenderStorage` has to pass. Each one opens its own empty storage. */
export function testTenderStorage(openEmpty: () => Promise<StorageUnderTest>): void {
	const older = tender({ publicationNumber: '100-2026', title: 'Before the correction' });
	const newer = tender({ publicationNumber: '200-2026', title: 'After the correction' });

	it('adds new tenders to the saved ones', async () => {
		const { storage, readSaved } = await openEmpty();
		const first = tender({ id: 'procedure-1' });
		const second = tender({ id: 'procedure-2' });
		const third = tender({ id: 'procedure-3' });

		const results = [await storage.save([first]), await storage.save([second, third])];

		expect(results).toEqual([
			{ added: 1, updated: 0 },
			{ added: 2, updated: 0 },
		]);
		const saved = await readSaved();
		expect(saved).toHaveLength(3);
		expect(saved).toEqual(expect.arrayContaining([first, second, third]));
	});

	it('changes nothing when the same tender is saved again', async () => {
		const { storage, readSaved } = await openEmpty();
		await storage.save([tender()]);

		const result = await storage.save([tender()]);

		expect(result).toEqual({ added: 0, updated: 0 });
		expect(await readSaved()).toEqual([tender()]);
	});

	it('takes over what the job now reads differently from the same notice', async () => {
		const { storage, readSaved } = await openEmpty();
		await storage.save([tender({ buyers: [] })]);

		const result = await storage.save([tender({ buyers: ['Gmina Pszczyna'] })]);

		expect(result).toEqual({ added: 0, updated: 0 });
		expect(await readSaved()).toEqual([tender({ buyers: ['Gmina Pszczyna'] })]);
	});

	it('replaces a tender when a newer notice arrives', async () => {
		const { storage, readSaved } = await openEmpty();
		await storage.save([older]);

		const result = await storage.save([newer]);

		expect(result).toEqual({ added: 0, updated: 1 });
		expect(await readSaved()).toEqual([newer]);
	});

	it('keeps a tender when an older notice arrives', async () => {
		const { storage, readSaved } = await openEmpty();
		await storage.save([newer]);

		const result = await storage.save([older]);

		expect(result).toEqual({ added: 0, updated: 0 });
		expect(await readSaved()).toEqual([newer]);
	});

	it.each([
		{ order: 'the older one first', notices: [older, newer], updated: 1 },
		{ order: 'the newer one first', notices: [newer, older], updated: 0 },
	])('keeps the newer of two notices saved together, $order', async ({ notices, updated }) => {
		const { storage, readSaved } = await openEmpty();

		const result = await storage.save(notices);

		expect(result).toEqual({ added: 1, updated });
		expect(await readSaved()).toEqual([newer]);
	});
}
