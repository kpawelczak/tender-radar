import { scoredContent } from '@tender-radar/api/core';
import { Fit } from '@tender-radar/common/interface';
import { tender } from '@tender-radar/common/interface/testing';
import { LabelledNotice } from '../labelled-notices';

export function labelledNotice(changes: Partial<LabelledNotice> = {}): LabelledNotice {
	return {
		...scoredContent(tender()),
		publicationNumber: '100-2026',
		link: 'https://ted.example/100-2026',
		fit: Fit.GOOD,
		reason: 'Design of sewers in the region.',
		quotes: ['Projekt kanalizacji'],
		...changes,
	};
}
