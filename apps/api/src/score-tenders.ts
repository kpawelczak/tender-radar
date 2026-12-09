import { SSMClient } from '@aws-sdk/client-ssm';
import { ClaudeScorer, readScoringSettings, scoreTenders } from '@tender-radar/api/scoring';
import { toPolishTime } from '@tender-radar/common/utils';
import { openStorage } from './open-storage';
import { readApiKey } from './read-api-key';

/** Started by AWS Lambda. */
export async function handler(): Promise<void> {
	const settings = readScoringSettings(process.env);

	await scoreTenders(settings, {
		scorer: new ClaudeScorer({
			apiKey: await readApiKey(process.env, new SSMClient()),
			model: settings.model,
			http: fetch,
		}),
		storage: openStorage(process.env),
		logger: console,
		now: toPolishTime(new Date()),
	});
}
