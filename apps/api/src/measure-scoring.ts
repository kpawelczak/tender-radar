import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { requiredSetting } from '@tender-radar/api/core';
import {
	ClaudeScorer,
	labelledNotices,
	measureScoring,
	modelPrice,
	scoringReport,
} from '@tender-radar/api/scoring';
import { toPolishTime } from '@tender-radar/common/utils';

const REPORTS_FOLDER = 'docs/scoring';

const model = requiredSetting(process.env, 'SCORING_MODEL');
const price = modelPrice(model);
const scorer = new ClaudeScorer({
	apiKey: requiredSetting(process.env, 'ANTHROPIC_API_KEY'),
	model,
	http: fetch,
});

const measurements = await measureScoring(labelledNotices(), scorer);
const { date } = toPolishTime(new Date());
const report = scoringReport({ model, price, usage: scorer.usage, date, measurements });

const path = join(REPORTS_FOLDER, report.fileName);
await mkdir(REPORTS_FOLDER, { recursive: true });
await writeFile(path, report.text);
console.info(`Saved the report in ${path}`);
