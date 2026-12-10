import { CloudFrontKeyValueStoreClient } from '@aws-sdk/client-cloudfront-keyvaluestore';
import { S3Client } from '@aws-sdk/client-s3';
import { SitePageStore } from './site-page-store';

interface Sent {
	command: string;
	input: Record<string, unknown>;
}

type Answer = (command: string, input: Record<string, unknown>) => object;

const SETTINGS = {
	bucket: 'site',
	keyValueStore: 'arn:aws:cloudfront::123456789012:key-value-store/ready-pages',
};

/** Keeps the command in `sent`, and gives what `answer` returns as the response. */
function reply(sent: Sent[], answer: Answer, command: string | undefined, input: object) {
	const entry = { command: command ?? '', input: input as Record<string, unknown> };
	sent.push(entry);
	return { output: { $metadata: {}, ...answer(entry.command, entry.input) }, response: null };
}

/** The clients never send a request: every command gets the answer of `answer`. */
function fakeS3(answer: Answer = () => ({})) {
	const sent: Sent[] = [];
	const client = new S3Client({ region: 'local' });
	client.middlewareStack.add(
		(_next, { commandName }) =>
			async ({ input }) =>
				reply(sent, answer, commandName, input),
	);
	return { client, sent };
}

function fakeKeyValues(answer: Answer = () => ({})) {
	const sent: Sent[] = [];
	const client = new CloudFrontKeyValueStoreClient({ region: 'local' });
	client.middlewareStack.add(
		(_next, { commandName }) =>
			async ({ input }) =>
				reply(sent, answer, commandName, input),
	);
	return { client, sent };
}

/** Answers like a store at version `etag-<n>`, which every update moves on by one. */
function versionedStore() {
	let version = 0;
	return fakeKeyValues((command) => {
		if (command === 'UpdateKeysCommand') version++;
		return { ETag: `etag-${version}` };
	});
}

function pageHashes(count: number): Map<string, string> {
	return new Map(
		Array.from({ length: count }, (_, index) => [`tenders/${index}/index.html`, `hash-${index}`]),
	);
}

describe('SitePageStore', () => {
	it('gives the hash of every page in the store, from every part of the list', async () => {
		const keyValues = fakeKeyValues((_command, { NextToken }) =>
			NextToken === 'part-2'
				? { Items: [{ Key: 'tenders/1/index.html', Value: 'hash-1' }] }
				: { Items: [{ Key: 'index.html', Value: 'hash-0' }], NextToken: 'part-2' },
		);
		const store = new SitePageStore(fakeS3().client, keyValues.client, SETTINGS);

		const hashes = await store.hashes();

		expect(hashes).toEqual(
			new Map([
				['index.html', 'hash-0'],
				['tenders/1/index.html', 'hash-1'],
			]),
		);
		expect(keyValues.sent.map(({ input }) => input)).toEqual([
			{ KvsARN: SETTINGS.keyValueStore, MaxResults: 50, NextToken: undefined },
			{ KvsARN: SETTINGS.keyValueStore, MaxResults: 50, NextToken: 'part-2' },
		]);
	});

	it('leaves out an item without a key or a value', async () => {
		const keyValues = fakeKeyValues(() => ({
			Items: [
				{ Key: 'index.html', Value: 'hash-0' },
				{ Key: 'tenders/1/index.html', Value: undefined },
				{ Key: undefined, Value: 'hash-2' },
			],
		}));
		const store = new SitePageStore(fakeS3().client, keyValues.client, SETTINGS);

		const hashes = await store.hashes();

		expect(hashes).toEqual(new Map([['index.html', 'hash-0']]));
	});

	it('uploads a page to the folder of the ready pages, as HTML the browser asks for every time', async () => {
		const s3 = fakeS3();
		const store = new SitePageStore(s3.client, fakeKeyValues().client, SETTINGS);

		await store.save('tenders/1/index.html', '<p>Tender</p>');

		expect(s3.sent).toEqual([
			{
				command: 'PutObjectCommand',
				input: {
					Bucket: 'site',
					// CloudFront's rule sends visitors to this folder, so a rename must fail here.
					Key: 'ready/tenders/1/index.html',
					Body: '<p>Tender</p>',
					ContentType: 'text/html; charset=utf-8',
					CacheControl: 'no-cache',
				},
			},
		]);
	});

	it('adds the path and the hash of every published page to the store', async () => {
		const keyValues = versionedStore();
		const store = new SitePageStore(fakeS3().client, keyValues.client, SETTINGS);

		await store.publish(pageHashes(2));

		expect(keyValues.sent.at(-1)?.input).toEqual({
			KvsARN: SETTINGS.keyValueStore,
			IfMatch: 'etag-0',
			Puts: [
				{ Key: 'tenders/0/index.html', Value: 'hash-0' },
				{ Key: 'tenders/1/index.html', Value: 'hash-1' },
			],
		});
	});

	it.each([
		{ count: 50, sizes: [50] },
		{ count: 51, sizes: [50, 1] },
		{ count: 101, sizes: [50, 50, 1] },
	])('publishes $count pages in updates of $sizes keys', async ({ count, sizes }) => {
		const keyValues = versionedStore();
		const store = new SitePageStore(fakeS3().client, keyValues.client, SETTINGS);

		await store.publish(pageHashes(count));

		const updates = keyValues.sent.filter(({ command }) => command === 'UpdateKeysCommand');
		expect(updates.map(({ input }) => (input['Puts'] as unknown[]).length)).toEqual(sizes);
	});

	it('starts from the version of the store, and gives each update the version the last one returned', async () => {
		const keyValues = versionedStore();
		const store = new SitePageStore(fakeS3().client, keyValues.client, SETTINGS);

		await store.publish(pageHashes(101));

		expect(keyValues.sent.map(({ command, input }) => [command, input['IfMatch']])).toEqual([
			['DescribeKeyValueStoreCommand', undefined],
			['UpdateKeysCommand', 'etag-0'],
			['UpdateKeysCommand', 'etag-1'],
			['UpdateKeysCommand', 'etag-2'],
		]);
	});

	it('fails when a page cannot be uploaded', async () => {
		const s3 = fakeS3(() => {
			throw new Error('Access denied');
		});
		const store = new SitePageStore(s3.client, fakeKeyValues().client, SETTINGS);

		const saving = store.save('index.html', '<p>List</p>');

		await expect(saving).rejects.toThrow('Access denied');
	});

	it('fails when the store changed in between, and stops updating it', async () => {
		const keyValues = fakeKeyValues((command) => {
			if (command === 'UpdateKeysCommand') throw new Error('The version does not match');
			return { ETag: 'etag-0' };
		});
		const store = new SitePageStore(fakeS3().client, keyValues.client, SETTINGS);

		const publishing = store.publish(pageHashes(51));

		await expect(publishing).rejects.toThrow('The version does not match');
		expect(keyValues.sent.filter(({ command }) => command === 'UpdateKeysCommand')).toHaveLength(1);
	});
});
