import { requiredSetting } from '@tender-radar/api/core';
import { ClaudeScorer, readScoringSettings, scoreTenders } from '@tender-radar/api/scoring';
import { FileTenderStorage } from '@tender-radar/api/storage';
import { toPolishTime } from '@tender-radar/common/utils';

const settings = readScoringSettings(process.env);

await scoreTenders(settings, {
	scorer: new ClaudeScorer({
		apiKey: requiredSetting(process.env, 'ANTHROPIC_API_KEY'),
		model: settings.model,
		http: fetch,
	}),
	storage: new FileTenderStorage(requiredSetting(process.env, 'TENDERS_FILE')),
	logger: console,
	now: toPolishTime(new Date()),
});
