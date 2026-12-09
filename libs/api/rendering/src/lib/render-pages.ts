import { createHash } from 'node:crypto';
import { TenderStorage } from '@tender-radar/api/core';
import { PageData, TenderList } from '@tender-radar/common/interface';
import { isPast, PolishTime } from '@tender-radar/common/utils';

export interface PageRenderer {
	/** The HTML of the page at `url`, such as `/tenders/<id>`, rendered with `data`. */
	render(url: string, data: PageData): Promise<string>;
}

/** Where the pages are kept, by their path: `index.html` and `tenders/<id>/index.html`. */
export interface PageStore {
	/** The `pageHash` of every saved page, by its path. */
	hashes(): Promise<Map<string, string>>;
	save(path: string, html: string): Promise<void>;
}

export interface RenderPagesDependencies {
	renderer: PageRenderer;
	storage: Pick<TenderStorage, 'list' | 'get' | 'fetchedAt'>;
	pages: PageStore;
	logger: Pick<Console, 'info' | 'warn'>;
	now: PolishTime;
}

/** TED's procedure identifiers are UUIDs. Anything else could lead out of the folder. */
const TENDER_ID = /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/;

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
	let changed = 0;

	const renderPage = async (path: string, url: string, data: PageData) => {
		const html = await renderer.render(url, data);
		rendered++;
		if (saved.get(path) === pageHash(html)) return;
		await pages.save(path, html);
		changed++;
	};

	for (const { id } of tenders) {
		const tender = TENDER_ID.test(id) ? await storage.get(id) : null;
		if (!tender) {
			logger.warn(`Skipped the tender ${id}, which has no page`);
			continue;
		}
		const { hadScore, ...details } = tender;
		await renderPage(`tenders/${id}/index.html`, `/tenders/${id}`, { tender: details });
	}

	// A tender that is closed now stays closed, so the list leaves those out. The browser hides
	// the ones that close later.
	const list: TenderList = {
		fetchedAt: fetchedAt?.toISOString() ?? null,
		tenders: tenders.filter(({ deadline }) => !deadline || !isPast(deadline, now)),
	};
	await renderPage('index.html', '/', { list });

	logger.info(`Rendered ${rendered} pages, and saved the ${changed} that changed`);
}
