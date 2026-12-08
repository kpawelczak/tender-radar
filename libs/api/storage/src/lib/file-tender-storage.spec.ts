import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { FileTenderStorage } from './file-tender-storage';
import { tender, testTenderStorage } from './test-tender-storage';

describe('FileTenderStorage', () => {
	let folder: string;

	beforeEach(async () => {
		folder = await mkdtemp(join(tmpdir(), 'tender-storage-'));
	});

	afterEach(() => rm(folder, { recursive: true }));

	testTenderStorage(async () => {
		const path = join(folder, 'tenders.json');
		return {
			storage: new FileTenderStorage(path),
			readSaved: async () => JSON.parse(await readFile(path, 'utf8')),
		};
	});

	it('creates the file and its folders when they are missing', async () => {
		const path = join(folder, 'new', 'data', 'tenders.json');

		await new FileTenderStorage(path).save([tender()]);

		expect(JSON.parse(await readFile(path, 'utf8'))).toEqual([tender()]);
	});

	it('fails without overwriting a file that it cannot read', async () => {
		const path = join(folder, 'tenders.json');
		await writeFile(path, '[{ "id": "procedure-1", ');

		const result = new FileTenderStorage(path).save([tender()]);

		await expect(result).rejects.toThrow(`Cannot read the saved tenders from ${path}`);
		expect(await readFile(path, 'utf8')).toBe('[{ "id": "procedure-1", ');
	});
});
