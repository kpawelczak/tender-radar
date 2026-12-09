import { createHash } from 'node:crypto';
import { TENDER_ID, TenderStorage, toTenderDetails } from '@tender-radar/api/core';
import { PageData, TenderList } from '@tender-radar/common/interface';
import { isPast, PolishTime } from '@tender-radar/common/utils';

export interface PageRenderer {
	/** The HTML of the page at `url`, such as `/tenders/<id>`, rendered with `data`. */
	render(url: string, data: PageData): Promise<string>;
}

/** Where the pages are kept, by their path: `index.html` and `tenders/<id>/index.html`. */
export interface PageStore {
	/** The `pageHash` of every published page, by its path. */
	hashes(): Promise<Map<string, string>>;
	/** Saves a page. Visitors may not get it before it's published. */
	save(path: string, html: string): Promise<void>;
	/** Gives visitors the pages saved since, with their `pageHash` by their path. */
	publish(hashes: Map<string, string>): Promise<void>;
}

export interface RenderPagesDependencies {
	renderer: PageRenderer;
	storage: Pick<TenderStorage, 'list' | 'get' | 'fetchedAt'>;
	pages: PageStore;
	logger: Pick<Console, 'info' | 'warn'>;
	now: PolishTime;
}

/** MD5 in hex, which is also what S3 gives as the ETag of a file uploaded in one part. */
export function pageHash(html: string): string {
	return createHash('md5').update(html).digest('hex');
}

/**
 * Renders the list and the page of every listed tender, and saves only the pages that differ
 * from the saved ones. So a new tender, a changed tender and a new version of the app need no
 * special handling.
 */
export async function renderPages({
	renderer,
	storage,
	pages,
	logger,
	now,
}: RenderPagesDependencies): Promise<void> {
	const [listed, fetchedAt, saved] = await Promise.all([
		storage.list(now.date),
		storage.fetchedAt(),
		pages.hashes(),
	]);
	// The same data gives the same page, also when the storage returns it in another order.
	const tenders = listed.toSorted((a, b) => a.id.localeCompare(b.id));
	let rendered = 0;
	const changed = new Map<string, string>();

	const renderPage = async (path: string, url: string, data: PageData) => {
		const html = await renderer.render(url, data);
		rendered++;
		const hash = pageHash(html);
		if (saved.get(path) === hash) return;
		await pages.save(path, html);
		changed.set(path, hash);
	};

	for (const { id } of tenders) {
		// Anything but a UUID could lead out of the folder.
		const tender = TENDER_ID.test(id) ? await storage.get(id) : null;
		if (!tender) {
			logger.warn(`Skipped the tender ${id}, which has no page`);
			continue;
		}
		await renderPage(`tenders/${id}/index.html`, `/tenders/${id}`, {
			tender: toTenderDetails(tender),
		});
	}

	// A tender that is closed now stays closed, so the list leaves those out. The browser hides
	// the ones that close later.
	const list: TenderList = {
		fetchedAt: fetchedAt?.toISOString() ?? null,
		tenders: tenders.filter(({ deadline }) => !deadline || !isPast(deadline, now)),
	};
	await renderPage('index.html', '/', { list });

	// Together at the end, because every update of the KeyValueStore is a request of its own.
	if (changed.size) await pages.publish(changed);
	logger.info(`Rendered ${rendered} pages, and saved the ${changed.size} that changed`);
}
