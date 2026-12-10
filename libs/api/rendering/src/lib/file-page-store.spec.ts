import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { FilePageStore } from './file-page-store';
import { pageHash } from './render-pages';

describe('FilePageStore', () => {
	let folder: string;

	beforeEach(async () => {
		folder = await mkdtemp(join(tmpdir(), 'page-store-'));
	});

	afterEach(() => rm(folder, { recursive: true }));

	it('has no pages when the folder is missing', async () => {
		const store = new FilePageStore(join(folder, 'missing'));

		const hashes = await store.hashes();

		expect(hashes).toEqual(new Map());
	});

	it('gives the hash of every saved page by its path, with slashes on every system', async () => {
		await mkdir(join(folder, 'tenders', '1'), { recursive: true });
		await writeFile(join(folder, 'index.html'), '<p>List</p>');
		await writeFile(join(folder, 'tenders', '1', 'index.html'), '<p>Tender</p>');
		const store = new FilePageStore(folder);

		const hashes = await store.hashes();

		expect(hashes).toEqual(
			new Map([
				['index.html', pageHash('<p>List</p>')],
				['tenders/1/index.html', pageHash('<p>Tender</p>')],
			]),
		);
	});

	it('leaves out the files that are not pages', async () => {
		await writeFile(join(folder, 'index.html'), '<p>List</p>');
		await writeFile(join(folder, 'notes.txt'), 'Not a page');
		const store = new FilePageStore(folder);

		const hashes = await store.hashes();

		expect([...hashes.keys()]).toEqual(['index.html']);
	});

	it('saves a page and creates the folders it needs', async () => {
		const store = new FilePageStore(join(folder, 'pages'));

		await store.save('tenders/1/index.html', '<p>Tender</p>');

		expect(await readFile(join(folder, 'pages', 'tenders', '1', 'index.html'), 'utf8')).toBe(
			'<p>Tender</p>',
		);
		expect(await store.hashes()).toEqual(
			new Map([['tenders/1/index.html', pageHash('<p>Tender</p>')]]),
		);
	});
});
