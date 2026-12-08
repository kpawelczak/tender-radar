import { Page } from '@playwright/test';
import { TenderList, TenderListItem, TenderScore } from '@tender-radar/common/interface';
import { tenderScore } from '@tender-radar/common/interface/testing';

/** 9:00 in Poland. */
const NOW = new Date('2026-12-08T08:00:00Z');

export const FLOOD_PROTECTION = tender({
	id: 'flood-protection',
	title: 'Zabezpieczenie przeciwpowodziowe zlewni cieku Starowiejskiego, dokumentacja projektowa',
	buyers: ['Państwowe Gospodarstwo Wodne Wody Polskie'],
	publishedOn: '2026-12-08',
	deadline: { date: '2027-01-11', time: '10:00:00' },
	place: { cities: ['Pszczyna'], regions: ['PL22C'] },
	score: score(
		94,
		"Design only, for flood protection of a stream catchment in the office's region.",
	),
});

export const STORM_DRAINS = tender({
	id: 'storm-drains',
	title: 'Budowa kanalizacji deszczowej oraz zbiornika retencyjnego w rejonie al. Roździeńskiego',
	buyers: ['Katowickie Inwestycje S.A.', 'Miasto Katowice', 'Katowickie Wodociągi S.A.'],
	publishedOn: '2026-11-17',
	deadline: { date: '2026-12-17', time: '12:00:00' },
	place: { cities: ['Katowice'], regions: ['PL22A'] },
	score: score(55, 'Stormwater and retention in the region, but design and build.'),
});

export const SCHOOL_PARK = tender({
	id: 'school-park',
	title: 'Zagospodarowanie terenów zielonych przy Ekoszkole, etap I',
	buyers: ['Gmina Starachowice'],
	publishedOn: '2026-11-20',
	deadline: { date: '2026-12-21', time: '10:00:00' },
	place: { cities: [], regions: ['PL721'] },
	score: score(6, 'A school car park and a recreation park.'),
});

export const NOT_SCORED = tender({
	id: 'not-scored',
	title: 'Przebudowa ujęcia wody „Źródło” w Łodzi',
	buyers: ['Zakład Wodociągów i Kanalizacji'],
	publishedOn: '2026-12-07',
	deadline: { date: '2026-12-08', time: '11:00:00' },
	place: { cities: ['Łódź'], regions: ['PL711'] },
});

export const NOT_SCORED_WITHOUT_DEADLINE = tender({
	id: 'not-scored-without-deadline',
	title: 'Supplementary notice, bird monitoring system',
	buyers: ['Elektrownia Wiatrowa Baltica'],
	publishedOn: '2026-10-06',
	deadline: null,
	place: { cities: [], regions: [] },
});

/** Its deadline was an hour before the tests' time. */
export const CLOSED = tender({
	id: 'closed',
	title: 'Odbudowa koryta rzeki Olzy w km 0+000 - 5+850, dokumentacja projektowa',
	buyers: ['Państwowe Gospodarstwo Wodne Wody Polskie'],
	publishedOn: '2026-11-05',
	deadline: { date: '2026-12-08', time: '08:00:00' },
	place: { cities: ['Gorzyce'], regions: ['PL227'] },
	score: score(91, 'Design only, for repairing the bed and right bank of the Olza.'),
});

const LIST: TenderList = {
	fetchedAt: '2026-12-08T05:00:00.000Z',
	tenders: [
		NOT_SCORED_WITHOUT_DEADLINE,
		SCHOOL_PARK,
		NOT_SCORED,
		CLOSED,
		FLOOD_PROTECTION,
		STORM_DRAINS,
	],
};

const TENDERS_URL = '**/api/tenders';

export async function serveTenders(page: Page): Promise<void> {
	await page.clock.setFixedTime(NOW);
	await page.route(TENDERS_URL, (route) => route.fulfill({ json: LIST }));
}

export async function failToServeTenders(page: Page): Promise<void> {
	await page.clock.setFixedTime(NOW);
	await page.route(TENDERS_URL, (route) => route.fulfill({ status: 500 }));
}

function score(value: number, reason: string): TenderScore {
	return tenderScore({ value, reason: { pl: 'Powód po polsku', en: reason } });
}

function tender(fields: Omit<TenderListItem, 'link' | 'publicationNumber'>): TenderListItem {
	return {
		...fields,
		publicationNumber: '1-2026',
		link: `https://ted.europa.eu/pl/notice/-/detail/${fields.id}`,
	};
}
