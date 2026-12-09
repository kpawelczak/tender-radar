import { Fit } from '@tender-radar/common/interface';
import { tender, tenderScore } from '@tender-radar/common/interface/testing';
import { PolishTime } from '@tender-radar/common/utils';
import { Language } from '@tender-radar/web/core';
import { toDetails } from './tender-details.vm';

const NOW: PolishTime = { date: '2026-12-08', time: '12:00:00' };

describe('toDetails', () => {
	it('shows the score, the requirements and what they come from', () => {
		const score = tenderScore({
			value: 90,
			reason: { pl: 'Sam projekt', en: 'Design only' },
			requirements: { pl: ['Uzyskać pozwolenia'], en: ['Obtain the permits'] },
			model: 'some-model',
			version: 3,
		});

		const details = toDetails(tender({ score }), NOW, Language.ENGLISH);

		expect(details.score).toEqual({
			value: 90,
			reason: 'Design only',
			fit: Fit.GOOD,
			label: 'Good fit',
		});
		expect(details.requirements).toEqual(['Obtain the permits']);
		expect(details.facts).toContainEqual({
			label: 'Scored by',
			value: 'some-model, prompt version 3',
		});
	});

	it('leaves out everything about the score when there is none', () => {
		const details = toDetails(tender({ score: undefined }), NOW, Language.ENGLISH);

		expect(details.score).toBeNull();
		expect(details.requirements).toEqual([]);
		expect(details.facts.map(({ label }) => label)).toEqual(['Number', 'Published', 'Category']);
	});

	it('shows only the main category', () => {
		const categories = ['71322000', '71320000'];

		const details = toDetails(tender({ categories }), NOW, Language.ENGLISH);

		expect(details.facts.filter(({ label }) => label === 'Category')).toEqual([
			{ label: 'Category', value: 'CPV 71322000' },
		]);
	});

	it('leaves out the category when there is none', () => {
		const details = toDetails(tender({ categories: [] }), NOW, Language.ENGLISH);

		expect(details.facts.map(({ label }) => label)).toEqual(['Number', 'Published']);
	});

	it.each([
		{
			shown: 'all buyers and towns',
			place: { cities: ['Pszczyna', 'Tychy'], regions: ['PL22C'] },
			origin: 'Gmina Pszczyna, Powiat pszczyński, Pszczyna, Tychy',
		},
		{
			shown: 'the province when there is no town',
			place: { cities: [], regions: ['PL22C'] },
			origin: 'Gmina Pszczyna, Powiat pszczyński, woj. śląskie',
		},
		{
			shown: 'only the buyers when there is no town or province',
			place: { cities: [], regions: [] },
			origin: 'Gmina Pszczyna, Powiat pszczyński',
		},
	])('shows $shown', ({ place, origin }) => {
		const buyers = ['Gmina Pszczyna', 'Powiat pszczyński'];

		const details = toDetails(tender({ buyers, place }), NOW, Language.ENGLISH);

		expect(details.origin).toBe(origin);
	});

	describe('the summary for search engines and link previews', () => {
		it('is the reason for the score in the language of the page', () => {
			const score = tenderScore({ reason: { pl: 'Sam projekt', en: 'Design only' } });

			const details = toDetails(tender({ score }), NOW, Language.POLISH);

			expect(details.summary).toBe('Sam projekt');
		});

		it("is the notice's description when there is no score", () => {
			const description = 'Projekt kanalizacji sanitarnej';

			const details = toDetails(tender({ score: undefined, description }), NOW, Language.ENGLISH);

			expect(details.summary).toBe('Projekt kanalizacji sanitarnej');
		});

		it('is empty without a score or a description', () => {
			const details = toDetails(
				tender({ score: undefined, description: null }),
				NOW,
				Language.ENGLISH,
			);

			expect(details.summary).toBe('');
		});

		it('keeps a text of exactly 160 characters', () => {
			const description = 'a'.repeat(155) + ' bbbb';

			const details = toDetails(tender({ score: undefined, description }), NOW, Language.ENGLISH);

			expect(details.summary).toBe(description);
		});

		it('cuts a longer text after a whole word', () => {
			const description = 'a'.repeat(155) + ' bbbbbb';

			const details = toDetails(tender({ score: undefined, description }), NOW, Language.ENGLISH);

			expect(details.summary).toBe('a'.repeat(155) + '…');
		});

		it('cuts a longer text without spaces at 160 characters', () => {
			const description = 'a'.repeat(200);

			const details = toDetails(tender({ score: undefined, description }), NOW, Language.ENGLISH);

			expect(details.summary).toBe('a'.repeat(160) + '…');
		});
	});
});
