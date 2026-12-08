import { z } from 'zod';

const trimmed = z.string().trim();
/** A text by language, such as `{ pol: '…' }`. Polish notices are sometimes written in English. */
const text = z.record(z.string(), trimmed);
/** The same for a field that repeats, such as once per lot. */
const textList = z.record(z.string(), z.array(trimmed));
/** A date with an offset, such as `2026-12-08+01:00`. */
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}/);
/** A time with an offset, such as `10:00:00+01:00`. */
const time = z.string().regex(/^\d{2}:\d{2}:\d{2}/);

/** The fields of a notice that the job asks TED for. TED leaves out a field that has no value. */
export const tedNoticeSchema = z.object({
	'procedure-identifier': z.string().min(1),
	'publication-number': z.string().regex(/^\d+-\d{4}$/),
	'publication-date': date,
	links: z.object({ html: z.object({ POL: z.url() }) }),
	'title-proc': text,
	'description-proc': text.optional(),
	'buyer-name': textList.optional(),
	'main-classification-proc': z.array(trimmed).optional(),
	'classification-cpv': z.array(trimmed).optional(),
	'title-lot': textList.optional(),
	'description-lot': textList.optional(),
	'deadline-receipt-tender-date-lot': z.array(date).optional(),
	'deadline-receipt-tender-time-lot': z.array(time).optional(),
	'deadline-receipt-request-date-lot': z.array(date).optional(),
	'deadline-receipt-request-time-lot': z.array(time).optional(),
	'place-of-performance-city-lot': z.array(trimmed).optional(),
	'place-of-performance-subdiv-lot': z.array(trimmed).optional(),
});

export type TedNotice = z.infer<typeof tedNoticeSchema>;

export const TED_NOTICE_FIELDS = Object.keys(tedNoticeSchema.shape);
