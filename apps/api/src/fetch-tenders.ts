import { setTimeout } from 'node:timers/promises';
import { requiredSetting } from '@tender-radar/api/core';
import { fetchTenders, readFetchSettings, TedClient } from '@tender-radar/api/fetching';
import { FileTenderStorage } from '@tender-radar/api/storage';

await fetchTenders(readFetchSettings(process.env), {
	client: new TedClient({
		url: requiredSetting(process.env, 'TED_API_URL'),
		http: fetch,
		wait: setTimeout,
	}),
	storage: new FileTenderStorage(requiredSetting(process.env, 'TENDERS_FILE')),
	logger: console,
});
