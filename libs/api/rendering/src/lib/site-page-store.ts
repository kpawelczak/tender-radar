import {
	CloudFrontKeyValueStoreClient,
	DescribeKeyValueStoreCommand,
	ListKeysCommand,
	UpdateKeysCommand,
} from '@aws-sdk/client-cloudfront-keyvaluestore';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { PageStore } from './render-pages';

/** The folder in the site's bucket, so a deployment never replaces a page with an empty one. */
export const READY_PAGES_FOLDER = 'ready';

/** The most that one request may list or update. */
const KEYS_PER_REQUEST = 50;

export interface SitePageStoreSettings {
	/** The bucket that CloudFront serves the site from. */
	bucket: string;
	/** The ARN of the KeyValueStore that CloudFront's rule for the pages reads. */
	keyValueStore: string;
}

/**
 * Keeps the pages in the site's bucket, and their paths and hashes in a KeyValueStore. CloudFront's
 * rule sends a visitor to a page only when its path is in the store, so a page is published by
 * adding it there after it's uploaded.
 */
export class SitePageStore implements PageStore {
	constructor(
		private readonly s3: S3Client,
		private readonly keyValues: CloudFrontKeyValueStoreClient,
		private readonly settings: SitePageStoreSettings,
	) {}

	async hashes(): Promise<Map<string, string>> {
		const hashes = new Map<string, string>();
		let next: string | undefined;
		do {
			const { Items = [], NextToken } = await this.keyValues.send(
				new ListKeysCommand({
					KvsARN: this.settings.keyValueStore,
					MaxResults: KEYS_PER_REQUEST,
					NextToken: next,
				}),
			);
			for (const { Key, Value } of Items) if (Key && Value) hashes.set(Key, Value);
			next = NextToken;
		} while (next);
		return hashes;
	}

	async save(path: string, html: string): Promise<void> {
		await this.s3.send(
			new PutObjectCommand({
				Bucket: this.settings.bucket,
				Key: `${READY_PAGES_FOLDER}/${path}`,
				Body: html,
				ContentType: 'text/html; charset=utf-8',
				// The same as the pages of the build: the browser asks for a page every time.
				CacheControl: 'no-cache',
			}),
		);
	}

	async publish(hashes: Map<string, string>): Promise<void> {
		const puts = [...hashes].map(([Key, Value]) => ({ Key, Value }));
		const KvsARN = this.settings.keyValueStore;
		// Every update names the version it changes, and gives the next one.
		let { ETag } = await this.keyValues.send(new DescribeKeyValueStoreCommand({ KvsARN }));
		for (let start = 0; start < puts.length; start += KEYS_PER_REQUEST) {
			({ ETag } = await this.keyValues.send(
				new UpdateKeysCommand({
					KvsARN,
					IfMatch: ETag,
					Puts: puts.slice(start, start + KEYS_PER_REQUEST),
				}),
			));
		}
	}
}
