import { CloudFrontKeyValueStoreClient } from '@aws-sdk/client-cloudfront-keyvaluestore';
import { S3Client } from '@aws-sdk/client-s3';
// The KeyValueStore's API needs SigV4a signatures, and this makes the SDK able to create them.
import '@aws-sdk/signature-v4a';
import { requiredSetting } from '@tender-radar/api/core';
import { renderPages, SitePageStore, WebPageRenderer } from '@tender-radar/api/rendering';
import { toPolishTime } from '@tender-radar/common/utils';
import { openStorage } from './open-storage';

/** Started by AWS Lambda. */
export async function handler(): Promise<void> {
	await renderPages({
		renderer: await WebPageRenderer.load(requiredSetting(process.env, 'WEB_SERVER_FOLDER')),
		storage: openStorage(process.env),
		pages: new SitePageStore(new S3Client(), new CloudFrontKeyValueStoreClient(), {
			bucket: requiredSetting(process.env, 'PAGES_BUCKET'),
			keyValueStore: requiredSetting(process.env, 'READY_PAGES_STORE'),
		}),
		logger: console,
		now: toPolishTime(new Date()),
	});
}
