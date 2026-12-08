import { setTimeout } from 'node:timers/promises';
import { ConditionalCheckFailedException } from '@aws-sdk/client-dynamodb';
import {
	BatchGetCommand,
	DynamoDBDocumentClient,
	GetCommand,
	paginateQuery,
	PutCommand,
	UpdateCommand,
} from '@aws-sdk/lib-dynamodb';
import { SaveResult, scoredContent, TenderStorage } from '@tender-radar/api/core';
import { Tender, TenderListItem, TenderScore } from '@tender-radar/common/interface';
import { Change, mergeTender } from './merge-tender';
import { lastListedOn, toListItem } from './tender-list';
import { LIST_INDEX, LIST_KEY } from './tender-table';

/** A tender's own fields are next to these, so the index can hold only some of them. */
interface TenderRecord extends Tender {
	key: string;
	listKey: typeof LIST_KEY;
	lastListedOn: string;
	/** Goes up with every change, so a write notices when another job was faster. */
	revision: number;
}

interface SavedTender {
	tender: Tender;
	revision: number;
}

const LAST_FETCH_KEY = 'LAST_FETCH';

/** The most that DynamoDB gives at once. */
const BATCH_SIZE = 100;

/** DynamoDB's limit is 400 KB. The rest is room for a score. */
const MAX_TENDER_BYTES = 380 * 1024;

const RETRY_DELAY_MS = 100;

/** Keeps the tenders in a DynamoDB table made from `tenderTable`. Several jobs may use it at once. */
export class DynamoTenderStorage implements TenderStorage {
	constructor(
		private readonly client: DynamoDBDocumentClient,
		private readonly table: string,
	) {}

	async list(today: string): Promise<TenderListItem[]> {
		const pages = paginateQuery(
			{ client: this.client },
			{
				TableName: this.table,
				IndexName: LIST_INDEX,
				KeyConditionExpression: 'listKey = :listKey AND lastListedOn >= :today',
				ExpressionAttributeValues: { ':listKey': LIST_KEY, ':today': today },
			},
		);
		const tenders: TenderListItem[] = [];
		for await (const { Items = [] } of pages) {
			tenders.push(...(Items as TenderRecord[]).map(toListItem));
		}
		return tenders;
	}

	async get(id: string): Promise<Tender | null> {
		return (await this.load([id])).get(id)?.tender ?? null;
	}

	async save(tenders: readonly Tender[]): Promise<SaveResult> {
		const saved = await this.load(tenders.map(({ id }) => id));
		const result: SaveResult = { added: 0, updated: 0, tooLarge: [] };

		for (const fetched of tenders) {
			if (Buffer.byteLength(JSON.stringify(fetched)) > MAX_TENDER_BYTES) {
				result.tooLarge.push(fetched.publicationNumber);
				continue;
			}
			const change = await this.saveOne(fetched, saved);
			if (change === Change.ADDED) result.added++;
			if (change === Change.UPDATED) result.updated++;
		}
		return result;
	}

	async saveScore(scored: Tender, score: TenderScore): Promise<boolean> {
		const content = Object.entries(scoredContent(scored));
		return succeeds(
			this.client.send(
				new UpdateCommand({
					TableName: this.table,
					Key: { key: tenderKey(scored.id) },
					UpdateExpression: 'SET score = :score REMOVE hadScore ADD revision :one',
					ConditionExpression: content.map(([field]) => `#${field} = :${field}`).join(' AND '),
					ExpressionAttributeNames: Object.fromEntries(
						content.map(([field]) => [`#${field}`, field]),
					),
					ExpressionAttributeValues: {
						...Object.fromEntries(content.map(([field, value]) => [`:${field}`, value])),
						':score': score,
						':one': 1,
					},
				}),
			),
		);
	}

	async fetchedAt(): Promise<Date | null> {
		const { Item } = await this.client.send(
			new GetCommand({ TableName: this.table, Key: { key: LAST_FETCH_KEY } }),
		);
		return Item ? new Date(Item['fetchedAt']) : null;
	}

	async saveFetchedAt(moment: Date): Promise<void> {
		const Item = { key: LAST_FETCH_KEY, fetchedAt: moment.toISOString() };
		await this.client.send(new PutCommand({ TableName: this.table, Item }));
	}

	/** Starts over from the saved tender when another job changed it in the meantime. */
	private async saveOne(fetched: Tender, saved: Map<string, SavedTender>): Promise<Change> {
		const { id } = fetched;
		for (;;) {
			const current = saved.get(id);
			const { tender, change } = mergeTender(fetched, current?.tender);
			if (change === Change.NONE) return change;

			const revision = (current?.revision ?? 0) + 1;
			if (await this.replace(tender, revision)) {
				saved.set(id, { tender, revision });
				return change;
			}
			const latest = (await this.load([id])).get(id);
			if (latest) saved.set(id, latest);
		}
	}

	/** Returns false when the saved tender isn't the revision before this one. */
	private replace(tender: Tender, revision: number): Promise<boolean> {
		const record: TenderRecord = {
			...tender,
			key: tenderKey(tender.id),
			listKey: LIST_KEY,
			lastListedOn: lastListedOn(tender),
			revision,
		};
		return succeeds(
			this.client.send(
				new PutCommand({
					TableName: this.table,
					Item: record,
					...(revision === 1
						? { ConditionExpression: 'attribute_not_exists(revision)' }
						: {
								ConditionExpression: 'revision = :previous',
								ExpressionAttributeValues: { ':previous': revision - 1 },
							}),
				}),
			),
		);
	}

	private async load(ids: string[]): Promise<Map<string, SavedTender>> {
		const saved = new Map<string, SavedTender>();
		let keys: Record<string, unknown>[] = [...new Set(ids)].map((id) => ({ key: tenderKey(id) }));
		while (keys.length) {
			const { Responses, UnprocessedKeys } = await this.client.send(
				new BatchGetCommand({
					RequestItems: {
						[this.table]: { Keys: keys.slice(0, BATCH_SIZE), ConsistentRead: true },
					},
				}),
			);
			for (const record of (Responses?.[this.table] ?? []) as TenderRecord[]) {
				saved.set(record.id, fromRecord(record));
			}
			const unprocessed = UnprocessedKeys?.[this.table]?.Keys ?? [];
			if (unprocessed.length) await setTimeout(RETRY_DELAY_MS);
			keys = [...unprocessed, ...keys.slice(BATCH_SIZE)];
		}
		return saved;
	}
}

function tenderKey(id: string): string {
	return `TENDER#${id}`;
}

function fromRecord(record: TenderRecord): SavedTender {
	const { key, listKey, lastListedOn, revision, ...tender } = record;
	return { tender, revision };
}

async function succeeds(write: Promise<unknown>): Promise<boolean> {
	try {
		await write;
		return true;
	} catch (error) {
		if (error instanceof ConditionalCheckFailedException) return false;
		throw error;
	}
}
