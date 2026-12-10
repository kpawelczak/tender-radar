import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, sep } from 'node:path';
import { PageStore, pageHash } from './render-pages';

/** Keeps the pages in a folder, for development. */
export class FilePageStore implements PageStore {
	constructor(private readonly folder: string) {}

	async hashes(): Promise<Map<string, string>> {
		const files = await readdir(this.folder, { recursive: true }).catch(() => []);
		const hashes = new Map<string, string>();
		for (const file of files.filter((name) => name.endsWith('.html'))) {
			const html = await readFile(join(this.folder, file), 'utf8');
			hashes.set(file.split(sep).join('/'), pageHash(html));
		}
		return hashes;
	}

	async save(path: string, html: string): Promise<void> {
		const file = join(this.folder, path);
		await mkdir(dirname(file), { recursive: true });
		await writeFile(file, html);
	}

	async publish(): Promise<void> {
		// A saved file is already there.
	}
}
