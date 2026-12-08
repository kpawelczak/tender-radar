import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { tender } from '@tender-radar/common/interface/testing';
import { FileTenderStorage } from './file-tender-storage';
import { testTenderStorage } from './test-tender-storage';

describe('FileTenderStorage', () => {
	let folder: string;

	beforeEach(async () => {
		folder = await mkdtemp(join(tmpdir(), 'tender-storage-'));
	});

	afterEach(() => rm(folder, { recursive: true }));

	testTenderStorage(async () => new FileTenderStorage(join(folder, 'tenders.json')));

	it('creates the file and its folders when they are missing', async () => {
		const path = join(folder, 'new', 'data', 'tenders.json');

		await new FileTenderStorage(path).save([tender()]);

		expect(JSON.parse(await readFile(path, 'utf8'))).toEqual({
			fetchedAt: null,
			tenders: [tender()],
		});
	});

	it('reads a file from before it had the time of the last fetch', async () => {
		const path = join(folder, 'tenders.json');
		await writeFile(path, JSON.stringify([tender()]));
		const storage = new FileTenderStorage(path);

		const saved = [await storage.get('procedure-1'), await storage.fetchedAt()];

		expect(saved).toEqual([tender(), null]);
	});

	it('fails without overwriting a file that it cannot read', async () => {
		const path = join(folder, 'tenders.json');
		await writeFile(path, '[{ "id": "procedure-1", ');

		const result = new FileTenderStorage(path).save([tender()]);

		await expect(result).rejects.toThrow(`Cannot read the saved tenders from ${path}`);
		expect(await readFile(path, 'utf8')).toBe('[{ "id": "procedure-1", ');
	});
});
