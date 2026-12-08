import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { SaveResult, TenderStorage } from '@tender-radar/api/core';
import { Tender, TenderScore } from '@tender-radar/common/interface';
import { comparePublicationNumbers } from './compare-publication-numbers';
import { keepScore } from './keep-score';

/** Keeps the tenders in one JSON file, for development. Only one process may write to it. */
export class FileTenderStorage implements TenderStorage {
	constructor(private readonly path: string) {}

	async save(tenders: readonly Tender[]): Promise<SaveResult> {
		const saved = new Map((await this.list()).map((tender) => [tender.id, tender]));
		const result: SaveResult = { added: 0, updated: 0 };

		for (const tender of tenders) {
			const current = saved.get(tender.id);
			const order = current
				? comparePublicationNumbers(tender.publicationNumber, current.publicationNumber)
				: 0;
			if (order < 0) continue;

			saved.set(tender.id, keepScore(tender, current));
			if (!current) result.added++;
			else if (order > 0) result.updated++;
		}

		await this.write([...saved.values()]);
		return result;
	}

	async list(): Promise<Tender[]> {
		try {
			return JSON.parse(await readFile(this.path, 'utf8'));
		} catch (error) {
			if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
			throw new Error(`Cannot read the saved tenders from ${this.path}`, { cause: error });
		}
	}

	async saveScore(tenderId: string, score: TenderScore): Promise<void> {
		const tenders = await this.list();
		const tender = tenders.find(({ id }) => id === tenderId);
		if (!tender) throw new Error(`There is no tender with the ID ${tenderId}`);

		tender.score = score;
		delete tender.hadScore;
		await this.write(tenders);
	}

	/** Writes to a second file first, so a run that is interrupted doesn't leave half a file. */
	private async write(tenders: Tender[]): Promise<void> {
		const temporaryPath = `${this.path}.tmp`;
		await mkdir(dirname(this.path), { recursive: true });
		await writeFile(temporaryPath, JSON.stringify(tenders, null, '\t'));
		await rename(temporaryPath, this.path);
	}
}
