import { Tender, TenderDeadline, TenderLot } from '@tender-radar/common/interface';
import { z } from 'zod';
import { TedNotice, tedNoticeSchema } from './ted-notice';

/** Throws when the notice lacks what every tender needs, or isn't in the expected format. */
export function mapNotice(notice: unknown): Tender {
	const parsed = tedNoticeSchema.safeParse(notice);
	if (!parsed.success) throw new Error(z.prettifyError(parsed.error));

	const fields = parsed.data;
	const title = inPolish(fields['title-proc']);
	if (!title) throw new Error('The notice has no title');

	return {
		id: fields['procedure-identifier'],
		publicationNumber: fields['publication-number'],
		publishedOn: withoutOffset(fields['publication-date']),
		link: fields.links.html.POL,
		title,
		buyers: unique(inPolish(fields['buyer-name'])),
		description: inPolish(fields['description-proc']) ?? null,
		categories: unique([
			...(fields['main-classification-proc'] ?? []),
			...(fields['classification-cpv'] ?? []),
		]),
		lots: mapLots(fields),
		deadline:
			earliestDeadline(
				fields['deadline-receipt-tender-date-lot'],
				fields['deadline-receipt-tender-time-lot'],
			) ??
			earliestDeadline(
				fields['deadline-receipt-request-date-lot'],
				fields['deadline-receipt-request-time-lot'],
			),
		place: {
			cities: unique(fields['place-of-performance-city-lot']),
			regions: unique(fields['place-of-performance-subdiv-lot']),
		},
	};
}

/** TED sends the titles and the descriptions as two lists in the same order. */
function mapLots(fields: TedNotice): TenderLot[] {
	const titles = inPolish(fields['title-lot']) ?? [];
	const descriptions = inPolish(fields['description-lot']);
	if (descriptions && descriptions.length !== titles.length) {
		throw new Error(
			`The notice has ${titles.length} lot titles, but ${descriptions.length} lot descriptions`,
		);
	}
	return titles.map((title, index) => ({ title, description: descriptions?.[index] ?? null }));
}

/** The dates and the times are two lists in the same order, with one item per lot. */
function earliestDeadline(dates: string[] = [], times: string[] = []): TenderDeadline | null {
	const hasTimes = dates.length === times.length;
	const deadlines = dates.map((date, index) => ({
		date: withoutOffset(date),
		time: hasTimes ? withoutOffset(times[index]) : null,
	}));
	const sortKey = ({ date, time }: TenderDeadline) => `${date} ${time ?? ''}`;
	return deadlines.sort((a, b) => sortKey(a).localeCompare(sortKey(b)))[0] ?? null;
}

/** Buyers write the local time, but the offset next to it is sometimes wrong for the season. */
function withoutOffset(dateOrTime: string): string {
	return dateOrTime.replace(/(Z|[+-]\d{2}:\d{2})$/, '');
}

/** Falls back to the language the notice is written in. */
function inPolish<T>(texts: Record<string, T> = {}): T | undefined {
	return texts['pol'] ?? Object.values(texts)[0];
}

function unique(values: string[] = []): string[] {
	return [...new Set(values)];
}
