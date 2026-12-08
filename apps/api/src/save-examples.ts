import { rm } from 'node:fs/promises';
import { FileTenderStorage } from '@tender-radar/api/storage';
import { Tender } from '@tender-radar/common/interface';
import { addDays, daysUntil, toPolishTime } from '@tender-radar/common/utils';
import examples from './example-tenders.json';

/**
 * Saves the example tenders for `npm run start:dev`. The path isn't the setting `TENDERS_FILE`,
 * because this replaces the file, and the scores in the real one cost money.
 */
const EXAMPLES_FILE = 'data/example-tenders.json';

const now = new Date();
const daysSinceSaved = -daysUntil({ date: examples.savedOn, time: null }, toPolishTime(now));

/** Moves the dates, so the same tenders are open whenever the examples are used. */
function upToDate(tender: Tender): Tender {
	const { publishedOn, deadline } = tender;
	return {
		...tender,
		publishedOn: addDays(publishedOn, daysSinceSaved),
		deadline: deadline && { ...deadline, date: addDays(deadline.date, daysSinceSaved) },
	};
}

const storage = new FileTenderStorage(EXAMPLES_FILE);
await rm(EXAMPLES_FILE, { force: true });
await storage.save(examples.tenders.map(upToDate));
await storage.saveFetchedAt(now);
