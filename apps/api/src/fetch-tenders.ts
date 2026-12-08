import { setTimeout } from 'node:timers/promises';
import { requiredSetting } from '@tender-radar/api/core';
import { fetchTenders, readFetchSettings, TedClient } from '@tender-radar/api/fetching';
import { openStorage } from './open-storage';

/** Started by AWS Lambda. */
export async function handler(): Promise<void> {
	await fetchTenders(readFetchSettings(process.env), {
		client: new TedClient({
			url: requiredSetting(process.env, 'TED_API_URL'),
			http: fetch,
			wait: setTimeout,
		}),
		storage: openStorage(process.env),
		logger: console,
		now: () => new Date(),
	});
}
