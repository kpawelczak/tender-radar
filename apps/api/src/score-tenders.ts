import { requiredSetting } from '@tender-radar/api/core';
import { ClaudeScorer, readScoringSettings, scoreTenders } from '@tender-radar/api/scoring';
import { toPolishTime } from '@tender-radar/common/utils';
import { openStorage } from './open-storage';

const settings = readScoringSettings(process.env);

await scoreTenders(settings, {
	scorer: new ClaudeScorer({
		apiKey: requiredSetting(process.env, 'ANTHROPIC_API_KEY'),
		model: settings.model,
		http: fetch,
	}),
	storage: openStorage(process.env),
	logger: console,
	now: toPolishTime(new Date()),
});
