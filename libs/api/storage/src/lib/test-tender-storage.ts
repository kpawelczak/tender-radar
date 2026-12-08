import { TenderStorage } from '@tender-radar/api/core';
import { Tender } from '@tender-radar/common/interface';
import { tender, tenderScore } from '@tender-radar/common/interface/testing';

/** The tests that every `TenderStorage` has to pass. Each one opens its own empty storage. */
export function testTenderStorage(openEmpty: () => Promise<TenderStorage>): void {
	const older = tender({ publicationNumber: '100-2026', buyers: ['Before the correction'] });
	const newer = tender({ publicationNumber: '200-2026', buyers: ['After the correction'] });

	it('has no tenders at first', async () => {
		const storage = await openEmpty();

		expect(await storage.list()).toEqual([]);
	});

	it('adds new tenders to the saved ones', async () => {
		const storage = await openEmpty();
		const first = tender({ id: 'procedure-1' });
		const second = tender({ id: 'procedure-2' });
		const third = tender({ id: 'procedure-3' });

		const results = [await storage.save([first]), await storage.save([second, third])];

		expect(results).toEqual([
			{ added: 1, updated: 0 },
			{ added: 2, updated: 0 },
		]);
		const saved = await storage.list();
		expect(saved).toHaveLength(3);
		expect(saved).toEqual(expect.arrayContaining([first, second, third]));
	});

	it('changes nothing when the same tender is saved again', async () => {
		const storage = await openEmpty();
		await storage.save([tender()]);

		const result = await storage.save([tender()]);

		expect(result).toEqual({ added: 0, updated: 0 });
		expect(await storage.list()).toEqual([tender()]);
	});

	it('takes over what the job now reads differently from the same notice', async () => {
		const storage = await openEmpty();
		await storage.save([tender({ buyers: [] })]);

		const result = await storage.save([tender({ buyers: ['Gmina Pszczyna'] })]);

		expect(result).toEqual({ added: 0, updated: 0 });
		expect(await storage.list()).toEqual([tender({ buyers: ['Gmina Pszczyna'] })]);
	});

	it('replaces a tender when a newer notice arrives', async () => {
		const storage = await openEmpty();
		await storage.save([older]);

		const result = await storage.save([newer]);

		expect(result).toEqual({ added: 0, updated: 1 });
		expect(await storage.list()).toEqual([newer]);
	});

	it('keeps a tender when an older notice arrives', async () => {
		const storage = await openEmpty();
		await storage.save([newer]);

		const result = await storage.save([older]);

		expect(result).toEqual({ added: 0, updated: 0 });
		expect(await storage.list()).toEqual([newer]);
	});

	it.each([
		{ order: 'the older one first', notices: [older, newer], updated: 1 },
		{ order: 'the newer one first', notices: [newer, older], updated: 0 },
	])('keeps the newer of two notices saved together, $order', async ({ notices, updated }) => {
		const storage = await openEmpty();

		const result = await storage.save(notices);

		expect(result).toEqual({ added: 1, updated });
		expect(await storage.list()).toEqual([newer]);
	});

	describe('with scores', () => {
		it('saves the score of one tender, and replaces it with a later one', async () => {
			const storage = await openEmpty();
			const other = tender({ id: 'procedure-2' });
			await storage.save([tender({ id: 'procedure-1' }), other]);

			await storage.saveScore('procedure-1', tenderScore({ value: 55 }));
			await storage.saveScore('procedure-1', tenderScore({ value: 90 }));

			const saved = await storage.list();
			expect(saved).toHaveLength(2);
			expect(saved).toContainEqual(
				tender({ id: 'procedure-1', score: tenderScore({ value: 90 }) }),
			);
			expect(saved).toContainEqual(other);
		});

		it('fails to score a tender that is not saved', async () => {
			const storage = await openEmpty();

			const result = storage.saveScore('procedure-1', tenderScore());

			await expect(result).rejects.toThrow('procedure-1');
		});

		it('keeps the score when the same notice is fetched again', async () => {
			const storage = await openEmpty();
			await storage.save([tender()]);
			await storage.saveScore('procedure-1', tenderScore());

			await storage.save([tender()]);

			expect(await storage.list()).toEqual([tender({ score: tenderScore() })]);
		});

		it('keeps the score when a correction moves only the deadline', async () => {
			const storage = await openEmpty();
			await storage.save([tender()]);
			await storage.saveScore('procedure-1', tenderScore());
			const correction = tender({
				publicationNumber: '200-2026',
				publishedOn: '2026-12-08',
				deadline: { date: '2027-02-01', time: '12:00:00' },
			});

			await storage.save([correction]);

			expect(await storage.list()).toEqual([{ ...correction, score: tenderScore() }]);
		});

		it.each<{ field: string; change: Partial<Tender> }>([
			{ field: 'title', change: { title: 'Projekt i budowa kanalizacji' } },
			{ field: 'description', change: { description: 'Projekt i budowa' } },
			{ field: 'lots', change: { lots: [{ title: 'Część 1', description: 'Ulica Krótka' }] } },
			{ field: 'categories', change: { categories: ['45232400'] } },
			{ field: 'place', change: { place: { cities: ['Gdynia'], regions: ['PL633'] } } },
		])('removes the score when a correction changes the $field', async ({ change }) => {
			const storage = await openEmpty();
			await storage.save([tender()]);
			await storage.saveScore('procedure-1', tenderScore());
			const correction = tender({ publicationNumber: '200-2026', ...change });

			await storage.save([correction]);

			expect(await storage.list()).toEqual([{ ...correction, hadScore: true }]);
		});

		it('remembers that a tender had a score until it gets a new one', async () => {
			const storage = await openEmpty();
			const correction = tender({ publicationNumber: '200-2026', title: 'Projekt i budowa' });
			await storage.save([tender()]);
			await storage.saveScore('procedure-1', tenderScore());
			await storage.save([correction]);

			await storage.save([correction]);
			const beforeNewScore = await storage.list();
			await storage.saveScore('procedure-1', tenderScore({ value: 55 }));

			expect(beforeNewScore).toEqual([{ ...correction, hadScore: true }]);
			expect(await storage.list()).toEqual([{ ...correction, score: tenderScore({ value: 55 }) }]);
		});

		it('does not count a tender as scored before when it changes without a score', async () => {
			const storage = await openEmpty();
			const correction = tender({ publicationNumber: '200-2026', title: 'Projekt i budowa' });
			await storage.save([tender()]);

			await storage.save([correction]);

			expect(await storage.list()).toEqual([correction]);
		});
	});
}
