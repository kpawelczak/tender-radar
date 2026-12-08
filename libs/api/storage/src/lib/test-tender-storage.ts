import { TenderStorage } from '@tender-radar/api/core';
import { Tender } from '@tender-radar/common/interface';
import { tender, tenderScore } from '@tender-radar/common/interface/testing';

const contentChanges: { field: string; change: Partial<Tender> }[] = [
	{ field: 'title', change: { title: 'Projekt i budowa kanalizacji' } },
	{ field: 'description', change: { description: 'Projekt i budowa' } },
	{ field: 'lots', change: { lots: [{ title: 'Część 1', description: 'Ulica Krótka' }] } },
	{ field: 'categories', change: { categories: ['45232400'] } },
	{ field: 'place', change: { place: { cities: ['Gdynia'], regions: ['PL633'] } } },
];

/** The tests that every `TenderStorage` has to pass. Each one opens its own empty storage. */
export function testTenderStorage(openEmpty: () => Promise<TenderStorage>): void {
	const older = tender({ publicationNumber: '100-2026', buyers: ['Before the correction'] });
	const newer = tender({ publicationNumber: '200-2026', buyers: ['After the correction'] });

	it('is empty at first', async () => {
		const storage = await openEmpty();

		const saved = [
			await storage.list('2026-12-08'),
			await storage.get('procedure-1'),
			await storage.fetchedAt(),
		];

		expect(saved).toEqual([[], null, null]);
	});

	it('adds new tenders to the saved ones', async () => {
		const storage = await openEmpty();
		const first = tender({ id: 'procedure-1' });
		const second = tender({ id: 'procedure-2' });
		const third = tender({ id: 'procedure-3' });

		const results = [await storage.save([first]), await storage.save([second, third])];

		expect(results).toEqual([
			{ added: 1, updated: 0, tooLarge: [] },
			{ added: 2, updated: 0, tooLarge: [] },
		]);
		expect(await storage.get('procedure-1')).toEqual(first);
		expect(await storage.get('procedure-2')).toEqual(second);
		expect(await storage.get('procedure-3')).toEqual(third);
	});

	it('saves more tenders than one page of notices has', async () => {
		const storage = await openEmpty();
		const tenders = Array.from({ length: 260 }, (_, index) => tender({ id: `procedure-${index}` }));

		const results = [await storage.save(tenders), await storage.save(tenders)];

		expect(results).toEqual([
			{ added: 260, updated: 0, tooLarge: [] },
			{ added: 0, updated: 0, tooLarge: [] },
		]);
		expect(await storage.list('2026-12-08')).toHaveLength(260);
	});

	it('changes nothing when the same tender is saved again', async () => {
		const storage = await openEmpty();
		await storage.save([tender()]);

		const result = await storage.save([tender()]);

		expect(result).toEqual({ added: 0, updated: 0, tooLarge: [] });
		expect(await storage.get('procedure-1')).toEqual(tender());
	});

	it('takes over what the job now reads differently from the same notice', async () => {
		const storage = await openEmpty();
		await storage.save([tender({ buyers: [] })]);

		const result = await storage.save([tender({ buyers: ['Gmina Pszczyna'] })]);

		expect(result).toEqual({ added: 0, updated: 0, tooLarge: [] });
		expect(await storage.get('procedure-1')).toEqual(tender({ buyers: ['Gmina Pszczyna'] }));
	});

	it('replaces a tender when a newer notice arrives', async () => {
		const storage = await openEmpty();
		await storage.save([older]);

		const result = await storage.save([newer]);

		expect(result).toEqual({ added: 0, updated: 1, tooLarge: [] });
		expect(await storage.get('procedure-1')).toEqual(newer);
	});

	it('keeps a tender when an older notice arrives', async () => {
		const storage = await openEmpty();
		await storage.save([newer]);

		const result = await storage.save([older]);

		expect(result).toEqual({ added: 0, updated: 0, tooLarge: [] });
		expect(await storage.get('procedure-1')).toEqual(newer);
	});

	it.each([
		{ order: 'the older one first', notices: [older, newer], updated: 1 },
		{ order: 'the newer one first', notices: [newer, older], updated: 0 },
	])('keeps the newer of two notices saved together, $order', async ({ notices, updated }) => {
		const storage = await openEmpty();

		const result = await storage.save(notices);

		expect(result).toEqual({ added: 1, updated, tooLarge: [] });
		expect(await storage.get('procedure-1')).toEqual(newer);
	});

	it('remembers when the last fetch finished', async () => {
		const storage = await openEmpty();
		await storage.save([tender()]);

		await storage.saveFetchedAt(new Date('2026-12-07T10:00:00Z'));
		await storage.saveFetchedAt(new Date('2026-12-08T10:00:00Z'));

		expect(await storage.fetchedAt()).toEqual(new Date('2026-12-08T10:00:00Z'));
		expect(await storage.list('2026-12-08')).toHaveLength(1);
	});

	describe('as a list', () => {
		it.each([
			{ state: 'is open', dates: { deadline: { date: '2027-01-11', time: null } } },
			{ state: 'closed 30 days ago', dates: { deadline: { date: '2026-11-08', time: null } } },
			{
				state: 'has no deadline and was published 90 days ago',
				dates: { deadline: null, publishedOn: '2026-09-09' },
			},
		])('has a tender that $state', async ({ dates }) => {
			const storage = await openEmpty();
			await storage.save([tender(dates)]);

			const list = await storage.list('2026-12-08');

			expect(list.map(({ id }) => id)).toEqual(['procedure-1']);
		});

		it.each([
			{ state: 'closed 31 days ago', dates: { deadline: { date: '2026-11-07', time: null } } },
			{
				state: 'has no deadline and was published 91 days ago',
				dates: { deadline: null, publishedOn: '2026-09-08' },
			},
		])('leaves out a tender that $state, but still gives it by its ID', async ({ dates }) => {
			const storage = await openEmpty();
			await storage.save([tender(dates)]);

			const list = await storage.list('2026-12-08');

			expect(list).toEqual([]);
			expect(await storage.get('procedure-1')).toEqual(tender(dates));
		});

		it('brings a tender back when a correction moves its deadline', async () => {
			const storage = await openEmpty();
			await storage.save([tender({ deadline: { date: '2026-10-01', time: null } })]);
			const before = await storage.list('2026-12-08');

			await storage.save([
				tender({ publicationNumber: '200-2026', deadline: { date: '2027-01-11', time: null } }),
			]);

			expect(before).toEqual([]);
			expect(await storage.list('2026-12-08')).toHaveLength(1);
		});

		it('leaves out the long texts and the requirements', async () => {
			const storage = await openEmpty();
			await storage.save([tender()]);
			await storage.saveScore(tender(), tenderScore());

			const list = await storage.list('2026-12-08');

			expect(list).toEqual([
				{
					id: 'procedure-1',
					publicationNumber: '100-2026',
					publishedOn: '2026-12-04',
					link: 'https://ted.example/100-2026',
					title: 'Projekt kanalizacji',
					buyers: ['Gmina Pszczyna'],
					deadline: { date: '2027-01-11', time: '10:00:00' },
					place: { cities: ['Pszczyna'], regions: ['PL22C'] },
					score: {
						value: 90,
						reason: { pl: 'Sam projekt, w regionie.', en: 'Design only, in the region.' },
						model: 'claude-sonnet-5-5',
						version: 1,
					},
				},
			]);
		});
	});

	describe('with scores', () => {
		it('saves the score of one tender, and replaces it with a later one', async () => {
			const storage = await openEmpty();
			const other = tender({ id: 'procedure-2' });
			await storage.save([tender(), other]);

			const results = [
				await storage.saveScore(tender(), tenderScore({ value: 55 })),
				await storage.saveScore(tender(), tenderScore({ value: 90 })),
			];

			expect(results).toEqual([true, true]);
			expect(await storage.get('procedure-1')).toEqual(
				tender({ score: tenderScore({ value: 90 }) }),
			);
			expect(await storage.get('procedure-2')).toEqual(other);
		});

		it('saves the score of a tender without a description or lots', async () => {
			const storage = await openEmpty();
			const short = tender({ description: null, lots: [], place: { cities: [], regions: [] } });
			await storage.save([short]);

			const result = await storage.saveScore(short, tenderScore());

			expect(result).toBe(true);
			expect(await storage.get('procedure-1')).toEqual({ ...short, score: tenderScore() });
		});

		it('does not save the score of a tender that is not saved', async () => {
			const storage = await openEmpty();

			const result = await storage.saveScore(tender(), tenderScore());

			expect(result).toBe(false);
			expect(await storage.get('procedure-1')).toBeNull();
		});

		it('keeps the score when the same notice is fetched again', async () => {
			const storage = await openEmpty();
			await storage.save([tender()]);
			await storage.saveScore(tender(), tenderScore());

			await storage.save([tender()]);

			expect(await storage.get('procedure-1')).toEqual(tender({ score: tenderScore() }));
		});

		it('keeps the score when a correction moves only the deadline', async () => {
			const storage = await openEmpty();
			await storage.save([tender()]);
			await storage.saveScore(tender(), tenderScore());
			const correction = tender({
				publicationNumber: '200-2026',
				publishedOn: '2026-12-08',
				deadline: { date: '2027-02-01', time: '12:00:00' },
			});

			await storage.save([correction]);

			expect(await storage.get('procedure-1')).toEqual({ ...correction, score: tenderScore() });
		});

		it('saves the score when the deadline moved while the tender was being scored', async () => {
			const storage = await openEmpty();
			const correction = tender({
				publicationNumber: '200-2026',
				deadline: { date: '2027-02-01', time: '12:00:00' },
			});
			await storage.save([correction]);

			const result = await storage.saveScore(tender(), tenderScore());

			expect(result).toBe(true);
			expect(await storage.get('procedure-1')).toEqual({ ...correction, score: tenderScore() });
		});

		it.each(contentChanges)(
			'removes the score when a correction changes the $field',
			async ({ change }) => {
				const storage = await openEmpty();
				await storage.save([tender()]);
				await storage.saveScore(tender(), tenderScore());
				const correction = tender({ publicationNumber: '200-2026', ...change });

				await storage.save([correction]);

				expect(await storage.get('procedure-1')).toEqual({ ...correction, hadScore: true });
			},
		);

		it.each(contentChanges)(
			'does not save a score when the $field changed during the scoring',
			async ({ change }) => {
				const storage = await openEmpty();
				const correction = tender({ publicationNumber: '200-2026', ...change });
				await storage.save([correction]);

				const result = await storage.saveScore(tender(), tenderScore());

				expect(result).toBe(false);
				expect(await storage.get('procedure-1')).toEqual(correction);
			},
		);

		it('remembers that a tender had a score until it gets a new one', async () => {
			const storage = await openEmpty();
			const correction = tender({ publicationNumber: '200-2026', title: 'Projekt i budowa' });
			await storage.save([tender()]);
			await storage.saveScore(tender(), tenderScore());
			await storage.save([correction]);

			await storage.save([correction]);
			const beforeNewScore = await storage.get('procedure-1');
			await storage.saveScore(correction, tenderScore({ value: 55 }));

			expect(beforeNewScore).toEqual({ ...correction, hadScore: true });
			expect(await storage.get('procedure-1')).toEqual({
				...correction,
				score: tenderScore({ value: 55 }),
			});
		});

		it('does not count a tender as scored before when it changes without a score', async () => {
			const storage = await openEmpty();
			const correction = tender({ publicationNumber: '200-2026', title: 'Projekt i budowa' });
			await storage.save([tender()]);

			await storage.save([correction]);

			expect(await storage.get('procedure-1')).toEqual(correction);
		});
	});
}
