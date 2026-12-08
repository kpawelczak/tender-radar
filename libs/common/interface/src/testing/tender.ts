import { Tender, TenderScore } from '../lib/tender';

export function tender(changes: Partial<Tender> = {}): Tender {
	return {
		id: 'procedure-1',
		publicationNumber: '100-2026',
		publishedOn: '2026-12-04',
		link: 'https://ted.example/100-2026',
		title: 'Projekt kanalizacji',
		buyers: ['Gmina Pszczyna'],
		description: 'Projekt kanalizacji sanitarnej w Pszczynie',
		categories: ['71322000'],
		lots: [{ title: 'Część 1', description: 'Ulica Długa' }],
		deadline: { date: '2027-01-11', time: '10:00:00' },
		place: { cities: ['Pszczyna'], regions: ['PL22C'] },
		...changes,
	};
}

export function tenderScore(changes: Partial<TenderScore> = {}): TenderScore {
	return {
		value: 90,
		reason: { pl: 'Sam projekt, w regionie.', en: 'Design only, in the region.' },
		requirements: { pl: ['Uzyskać pozwolenia'], en: ['Obtain the permits'] },
		model: 'claude-sonnet-5-5',
		version: 1,
		...changes,
	};
}
