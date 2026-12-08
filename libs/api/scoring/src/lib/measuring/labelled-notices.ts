import { ScoredContent } from '@tender-radar/api/core';
import { LABELS, NoticeLabel } from './labels';
import notices from './notices.json';

export interface LabelledNotice extends NoticeLabel, ScoredContent {
	link: string;
}

/** A function, so that the jobs which don't call it are built without the texts. */
export function labelledNotices(): LabelledNotice[] {
	return LABELS.map((label) => {
		const notice = notices.find(
			({ publicationNumber }) => publicationNumber === label.publicationNumber,
		);
		if (!notice) throw new Error(`There is no text for the label of ${label.publicationNumber}`);
		return { ...notice, ...label };
	});
}
