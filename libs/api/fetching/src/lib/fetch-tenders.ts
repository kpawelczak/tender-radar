import { TenderStorage } from '@tender-radar/api/core';
import { Tender } from '@tender-radar/common/interface';
import { FetchSettings } from './fetch-settings';
import { mapNotice } from './map-notice';
import { TedClient } from './ted-client';
import { TED_NOTICE_FIELDS } from './ted-notice';

export interface FetchTendersDependencies {
	client: Pick<TedClient, 'search'>;
	storage: Pick<TenderStorage, 'save' | 'saveFetchedAt'>;
	logger: Pick<Console, 'info' | 'warn'>;
	now: () => Date;
}

/** Saves after every page, so a run that fails keeps what it already fetched. */
export async function fetchTenders(
	settings: FetchSettings,
	{ client, storage, logger, now }: FetchTendersDependencies,
): Promise<void> {
	const total = { notices: 0, skipped: 0, added: 0, updated: 0 };

	for await (const notices of client.search(buildQuery(settings), TED_NOTICE_FIELDS)) {
		const tenders = notices.flatMap((notice) => mapOrSkip(notice, logger));
		const { added, updated, tooLarge } = await storage.save(tenders);
		for (const number of tooLarge) logger.warn(`Skipped the notice ${number}:`, 'It is too large');

		total.notices += notices.length;
		total.skipped += notices.length - tenders.length + tooLarge.length;
		total.added += added;
		total.updated += updated;
	}

	await storage.saveFetchedAt(now());
	logger.info(
		`Read ${total.notices} notices, skipped ${total.skipped}. ` +
			`Added ${total.added} tenders, updated ${total.updated}.`,
	);
}

function buildQuery({ categories, country, lookBackDays }: FetchSettings): string {
	return [
		'form-type IN (competition)',
		`place-of-performance IN (${country})`,
		`classification-cpv IN (${categories.join(' ')})`,
		`publication-date >= today(-${lookBackDays})`,
	].join(' AND ');
}

function mapOrSkip(notice: unknown, logger: Pick<Console, 'warn'>): Tender[] {
	try {
		return [mapNotice(notice)];
	} catch (error) {
		const number = (notice as Record<string, unknown> | null)?.['publication-number'];
		logger.warn(`Skipped the notice ${number ?? 'without a number'}:`, (error as Error).message);
		return [];
	}
}
