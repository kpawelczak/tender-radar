import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { SaveResult, TenderStorage } from '@tender-radar/api/core';
import { Tender, TenderListItem, TenderScore } from '@tender-radar/common/interface';
import { Change, hasSameContent, mergeTender } from './merge-tender';
import { lastListedOn, toListItem } from './tender-list';

interface Content {
	/** ISO 8601 */
	fetchedAt: string | null;
	tenders: Tender[];
}

/** Keeps the tenders in one JSON file, for development. Only one process may write to it. */
export class FileTenderStorage implements TenderStorage {
	constructor(private readonly path: string) {}

	async list(today: string): Promise<TenderListItem[]> {
		const { tenders } = await this.read();
		return tenders.filter((tender) => lastListedOn(tender) >= today).map(toListItem);
	}

	async get(id: string): Promise<Tender | null> {
		const { tenders } = await this.read();
		return tenders.find((tender) => tender.id === id) ?? null;
	}

	async save(tenders: readonly Tender[]): Promise<SaveResult> {
		const content = await this.read();
		const saved = new Map(content.tenders.map((tender) => [tender.id, tender]));
		const result: SaveResult = { added: 0, updated: 0, tooLarge: [] };

		for (const fetched of tenders) {
			const { tender, change } = mergeTender(fetched, saved.get(fetched.id));
			saved.set(tender.id, tender);
			if (change === Change.ADDED) result.added++;
			if (change === Change.UPDATED) result.updated++;
		}

		await this.write({ ...content, tenders: [...saved.values()] });
		return result;
	}

	async saveScore(scored: Tender, score: TenderScore): Promise<boolean> {
		const content = await this.read();
		const tender = content.tenders.find(({ id }) => id === scored.id);
		if (!tender || !hasSameContent(tender, scored)) return false;

		tender.score = score;
		delete tender.hadScore;
		await this.write(content);
		return true;
	}

	async fetchedAt(): Promise<Date | null> {
		const { fetchedAt } = await this.read();
		return fetchedAt ? new Date(fetchedAt) : null;
	}

	async saveFetchedAt(moment: Date): Promise<void> {
		await this.write({ ...(await this.read()), fetchedAt: moment.toISOString() });
	}

	private async read(): Promise<Content> {
		try {
			const content: Content | Tender[] = JSON.parse(await readFile(this.path, 'utf8'));
			// Older files have only the tenders. Their scores cost money, so they are still read.
			return Array.isArray(content) ? { fetchedAt: null, tenders: content } : content;
		} catch (error) {
			if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
				return { fetchedAt: null, tenders: [] };
			}
			throw new Error(`Cannot read the saved tenders from ${this.path}`, { cause: error });
		}
	}

	/** Writes to a second file first, so a run that is interrupted doesn't leave half a file. */
	private async write(content: Content): Promise<void> {
		const temporaryPath = `${this.path}.tmp`;
		await mkdir(dirname(this.path), { recursive: true });
		await writeFile(temporaryPath, JSON.stringify(content, null, '\t'));
		await rename(temporaryPath, this.path);
	}
}
