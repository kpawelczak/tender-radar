import { fakeLogger } from '@tender-radar/api/core/testing';
import { PageData, Tender } from '@tender-radar/common/interface';
import { tender } from '@tender-radar/common/interface/testing';
import {
	PageRenderer,
	pageHash,
	PageStore,
	renderPages,
	RenderPagesDependencies,
} from './render-pages';

type Storage = RenderPagesDependencies['storage'];

const now = { date: '2026-12-08', time: '10:00:00' };

const FIRST = '00000000-0000-4000-8000-000000000001';
const SECOND = '00000000-0000-4000-8000-000000000002';

/** Knows the hash of a page only once it's published, as the store on AWS does. */
class MemoryPageStore implements PageStore {
	readonly pages = new Map<string, string>();
	/** What the store was asked to do, in order. */
	readonly steps: string[] = [];
	private readonly published = new Map<string, string>();

	async hashes(): Promise<Map<string, string>> {
		return new Map(this.published);
	}

	async save(path: string, html: string): Promise<void> {
		this.pages.set(path, html);
		this.steps.push(`save ${path}`);
	}

	async publish(hashes: Map<string, string>): Promise<void> {
		for (const [path, hash] of hashes) this.published.set(path, hash);
		this.steps.push(`publish ${[...hashes.keys()].join(', ')}`);
	}
}

/** The HTML holds everything the page was rendered with, so other data gives another page. */
function fakeRenderer() {
	return {
		render: vi.fn<PageRenderer['render']>(async (url, data) => `${url} ${JSON.stringify(data)}`),
	};
}

function fakeStorage(listed: Tender[], saved: Tender[] = listed): Storage {
	return {
		list: async () => listed,
		get: async (id) => saved.find((tender) => tender.id === id) ?? null,
		fetchedAt: async () => new Date('2026-12-08T05:00:00Z'),
	};
}

function listOn(renderer: ReturnType<typeof fakeRenderer>): PageData['list'] {
	const call = renderer.render.mock.calls.find(([url]) => url === '/');
	return call?.[1].list;
}

describe('renderPages', () => {
	it('saves the page of every listed tender and the list', async () => {
		const pages = new MemoryPageStore();
		const tenders = [tender({ id: FIRST }), tender({ id: SECOND })];

		await renderPages({
			renderer: fakeRenderer(),
			storage: fakeStorage(tenders),
			pages,
			logger: fakeLogger(),
			now,
		});

		expect([...pages.pages.keys()]).toEqual([
			`tenders/${FIRST}/index.html`,
			`tenders/${SECOND}/index.html`,
			'index.html',
		]);
	});

	it('renders the page of a tender with its details, at its address', async () => {
		const renderer = fakeRenderer();
		const listed = tender({ id: FIRST, hadScore: true });

		await renderPages({
			renderer,
			storage: fakeStorage([listed]),
			pages: new MemoryPageStore(),
			logger: fakeLogger(),
			now,
		});

		expect(renderer.render).toHaveBeenCalledWith(`/tenders/${FIRST}`, {
			tender: tender({ id: FIRST }),
		});
	});

	it('saves only the pages that changed since the last run', async () => {
		const pages = new MemoryPageStore();
		const tenders = [tender({ id: FIRST }), tender({ id: SECOND })];
		await renderPages({
			renderer: fakeRenderer(),
			storage: fakeStorage(tenders),
			pages,
			logger: fakeLogger(),
			now,
		});
		const save = vi.spyOn(pages, 'save');
		const logger = fakeLogger();
		const changed = [tender({ id: FIRST }), tender({ id: SECOND, title: 'Nowy tytuł' })];

		await renderPages({
			renderer: fakeRenderer(),
			storage: fakeStorage(tenders, changed),
			pages,
			logger,
			now,
		});

		expect(save.mock.calls.map(([path]) => path)).toEqual([`tenders/${SECOND}/index.html`]);
		expect(logger.info).toHaveBeenCalledWith('Rendered 3 pages, and saved the 1 that changed');
	});

	it('saves nothing when the storage gives the same tenders in another order', async () => {
		const pages = new MemoryPageStore();
		const first = tender({ id: FIRST });
		const second = tender({ id: SECOND });
		await renderPages({
			renderer: fakeRenderer(),
			storage: fakeStorage([first, second]),
			pages,
			logger: fakeLogger(),
			now,
		});
		const save = vi.spyOn(pages, 'save');

		await renderPages({
			renderer: fakeRenderer(),
			storage: fakeStorage([second, first]),
			pages,
			logger: fakeLogger(),
			now,
		});

		expect(save).not.toHaveBeenCalled();
	});

	it('leaves the closed tenders out of the list, and still renders their pages', async () => {
		const renderer = fakeRenderer();
		const tenders = [
			tender({ id: FIRST, deadline: { date: '2026-12-08', time: '09:59:59' } }),
			tender({ id: SECOND, deadline: { date: '2026-12-08', time: '10:00:00' } }),
		];

		await renderPages({
			renderer,
			storage: fakeStorage(tenders),
			pages: new MemoryPageStore(),
			logger: fakeLogger(),
			now,
		});

		expect(listOn(renderer)?.tenders.map(({ id }) => id)).toEqual([SECOND]);
		expect(renderer.render).toHaveBeenCalledWith(`/tenders/${FIRST}`, expect.anything());
	});

	it('keeps a tender without a deadline on the list, with the time of the last fetch', async () => {
		const renderer = fakeRenderer();

		await renderPages({
			renderer,
			storage: fakeStorage([tender({ id: FIRST, deadline: null })]),
			pages: new MemoryPageStore(),
			logger: fakeLogger(),
			now,
		});

		expect(listOn(renderer)).toEqual({
			fetchedAt: '2026-12-08T05:00:00.000Z',
			tenders: [tender({ id: FIRST, deadline: null })],
		});
	});

	it.each([
		{ name: 'an ID that is not a UUID', listed: tender({ id: '../../index' }) },
		{ name: 'a tender that is missing from the storage', listed: tender({ id: SECOND }) },
	])('skips $name and saves the other pages', async ({ listed }) => {
		const pages = new MemoryPageStore();
		const logger = fakeLogger();
		const storage = fakeStorage([tender({ id: FIRST }), listed], [tender({ id: FIRST })]);

		await renderPages({ renderer: fakeRenderer(), storage, pages, logger, now });

		expect([...pages.pages.keys()]).toEqual([`tenders/${FIRST}/index.html`, 'index.html']);
		expect(logger.warn).toHaveBeenCalledExactlyOnceWith(
			`Skipped the tender ${listed.id}, which has no page`,
		);
	});

	it('publishes the saved pages once all of them are saved, with the list last', async () => {
		const pages = new MemoryPageStore();

		await renderPages({
			renderer: fakeRenderer(),
			storage: fakeStorage([tender({ id: FIRST }), tender({ id: SECOND })]),
			pages,
			logger: fakeLogger(),
			now,
		});

		expect(pages.steps).toEqual([
			`save tenders/${FIRST}/index.html`,
			`save tenders/${SECOND}/index.html`,
			'save index.html',
			`publish tenders/${FIRST}/index.html, tenders/${SECOND}/index.html, index.html`,
		]);
	});

	it('publishes each page with the hash of its HTML', async () => {
		const pages = new MemoryPageStore();
		const publish = vi.spyOn(pages, 'publish');

		await renderPages({
			renderer: fakeRenderer(),
			storage: fakeStorage([tender({ id: FIRST })]),
			pages,
			logger: fakeLogger(),
			now,
		});

		expect(publish).toHaveBeenCalledExactlyOnceWith(
			new Map([...pages.pages].map(([path, html]) => [path, pageHash(html)])),
		);
	});

	it('publishes only the pages that changed since the last run', async () => {
		const pages = new MemoryPageStore();
		const tenders = [tender({ id: FIRST }), tender({ id: SECOND })];
		await renderPages({
			renderer: fakeRenderer(),
			storage: fakeStorage(tenders),
			pages,
			logger: fakeLogger(),
			now,
		});
		const publish = vi.spyOn(pages, 'publish');
		const changed = [tender({ id: FIRST }), tender({ id: SECOND, title: 'Nowy tytuł' })];

		await renderPages({
			renderer: fakeRenderer(),
			storage: fakeStorage(tenders, changed),
			pages,
			logger: fakeLogger(),
			now,
		});

		const path = `tenders/${SECOND}/index.html`;
		expect(publish).toHaveBeenCalledExactlyOnceWith(
			new Map([[path, pageHash(pages.pages.get(path) ?? '')]]),
		);
	});

	it('publishes nothing when no page changed', async () => {
		const pages = new MemoryPageStore();
		const tenders = [tender({ id: FIRST })];
		await renderPages({
			renderer: fakeRenderer(),
			storage: fakeStorage(tenders),
			pages,
			logger: fakeLogger(),
			now,
		});
		const publish = vi.spyOn(pages, 'publish');

		await renderPages({
			renderer: fakeRenderer(),
			storage: fakeStorage(tenders),
			pages,
			logger: fakeLogger(),
			now,
		});

		expect(publish).not.toHaveBeenCalled();
	});
});
