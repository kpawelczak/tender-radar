import { randomUUID } from 'node:crypto';
import { CreateTableCommand, DynamoDBClient, waitUntilTableExists } from '@aws-sdk/client-dynamodb';
import {
	BatchGetCommandInput,
	DynamoDBDocumentClient,
	PutCommandInput,
} from '@aws-sdk/lib-dynamodb';
import { requiredSetting } from '@tender-radar/api/core';
import { tender, tenderScore } from '@tender-radar/common/interface/testing';
import { DynamoTenderStorage } from './dynamo-tender-storage';
import { tenderTable } from './tender-table';
import { testTenderStorage } from './test-tender-storage';

const isSkipped = !process.env['DYNAMODB_TEST_URL'] && !process.env['CI'];

/** DynamoDB Local takes any key. AWS would reject this one. */
function openClient(): DynamoDBDocumentClient {
	const client = new DynamoDBClient({
		endpoint: requiredSetting(process.env, 'DYNAMODB_TEST_URL'),
		region: 'local',
		credentials: { accessKeyId: 'local', secretAccessKey: 'local' },
	});
	return DynamoDBDocumentClient.from(client);
}

type Keys = Record<string, unknown>[];

const TABLE = 'tenders';

/**
 * Keeps the records in a map and never sends a request. It reads at most `keysAtOnce` keys,
 * and leaves the others unprocessed. It saves every record without checking the condition.
 */
function fakeClient(
	records: Map<unknown, unknown>,
	keysAtOnce: number,
	onRead?: (keys: Keys) => void,
): DynamoDBDocumentClient {
	const client = DynamoDBDocumentClient.from(new DynamoDBClient({ region: 'local' }));
	client.middlewareStack.add(
		(_next, { commandName }) =>
			async ({ input }) => {
				if (commandName === 'PutItemCommand') {
					const { Item } = input as PutCommandInput;
					records.set(Item?.['key'], Item);
					return { output: { $metadata: {} }, response: null };
				}
				if (commandName !== 'BatchGetItemCommand') throw new Error(`No answer to ${commandName}`);

				const keys = (input as BatchGetCommandInput).RequestItems?.[TABLE].Keys ?? [];
				onRead?.(keys);
				const found = keys.slice(0, keysAtOnce).flatMap(({ key }) => records.get(key) ?? []);
				const unprocessed = keys.slice(keysAtOnce);
				const output = {
					$metadata: {},
					Responses: { [TABLE]: found },
					UnprocessedKeys: unprocessed.length ? { [TABLE]: { Keys: unprocessed } } : {},
				};
				return { output, response: null };
			},
		{ step: 'initialize' },
	);
	return client;
}

describe.skipIf(isSkipped)('DynamoTenderStorage', () => {
	let client: DynamoDBDocumentClient;

	beforeAll(() => {
		client = openClient();
	});

	afterAll(() => client?.destroy());

	async function createTable(): Promise<string> {
		const name = `tenders-${randomUUID()}`;
		await client.send(new CreateTableCommand(tenderTable(name)));
		await waitUntilTableExists({ client, maxWaitTime: 10, minDelay: 1 }, { TableName: name });
		return name;
	}

	testTenderStorage(async () => new DynamoTenderStorage(client, await createTable()));

	it('skips a tender that is too large, and saves the others', async () => {
		const storage = new DynamoTenderStorage(client, await createTable());
		const large = tender({
			id: 'large',
			publicationNumber: '1-2026',
			description: 'ł'.repeat(200 * 1024),
		});

		const result = await storage.save([large, tender()]);

		expect(result).toEqual({ added: 1, updated: 0, tooLarge: ['1-2026'] });
		expect(await storage.get('large')).toBeNull();
		expect(await storage.get('procedure-1')).toEqual(tender());
	});

	it('keeps a score that another job saves during a fetch', async () => {
		const table = await createTable();
		const storage = new DynamoTenderStorage(client, table);
		await storage.save([tender()]);
		const interrupted = openClient();
		interrupted.middlewareStack.add(
			(next, { commandName }) =>
				async (args) => {
					if (commandName === 'PutItemCommand') await saveScoreOnce();
					return next(args);
				},
			{ step: 'initialize' },
		);
		let isScored = false;
		async function saveScoreOnce(): Promise<void> {
			if (isScored) return;
			isScored = await storage.saveScore(tender(), tenderScore());
		}
		const correction = tender({
			publicationNumber: '200-2026',
			deadline: { date: '2027-02-01', time: '12:00:00' },
		});

		const result = await new DynamoTenderStorage(interrupted, table).save([correction]);

		expect(result).toEqual({ added: 0, updated: 1, tooLarge: [] });
		expect(isScored).toBe(true);
		expect(await storage.get('procedure-1')).toEqual({ ...correction, score: tenderScore() });
	});
});

describe('DynamoTenderStorage on a busy table', () => {
	it.each([
		{ name: 'asks once when every key is read', count: 2, keysAtOnce: 2, asked: [2] },
		{ name: 'asks again for the keys that are left', count: 5, keysAtOnce: 2, asked: [5, 3, 1] },
		{
			name: 'asks for the keys that are left together with the next ones',
			count: 150,
			keysAtOnce: 60,
			asked: [100, 90, 30],
		},
	])('$name', async ({ count, keysAtOnce, asked }) => {
		const records = new Map<unknown, unknown>();
		const tenders = Array.from({ length: count }, (_, index) => tender({ id: `${index}` }));
		await new DynamoTenderStorage(fakeClient(records, 100), TABLE).save(tenders);
		const onRead = vi.fn<(keys: Keys) => void>();
		const storage = new DynamoTenderStorage(fakeClient(records, keysAtOnce, onRead), TABLE);

		const result = await storage.save(tenders);

		expect(result).toEqual({ added: 0, updated: 0, tooLarge: [] });
		expect(onRead.mock.calls.map(([keys]) => keys.length)).toEqual(asked);
	});
});
