import { Language } from '@tender-radar/web/core';
import { updatedLabel } from './tender-list.vm';

describe('updatedLabel', () => {
	it.each([
		{
			name: 'summer time',
			fetchedAt: '2026-07-01T10:00:00Z',
			language: Language.ENGLISH,
			label: 'Updated 1 Jul 2026, 12:00',
		},
		{
			name: 'winter time',
			fetchedAt: '2026-12-08T10:00:00Z',
			language: Language.ENGLISH,
			label: 'Updated 8 Dec 2026, 11:00',
		},
		{
			name: 'the Polish date format',
			fetchedAt: '2026-12-08T10:00:00Z',
			language: Language.POLISH,
			label: 'Updated 8 gru 2026, 11:00',
		},
	])('shows the last fetch in $name', ({ fetchedAt, language, label }) => {
		expect(updatedLabel({ fetchedAt, tenders: [] }, language)).toBe(label);
	});

	it('shows nothing before the first fetch', () => {
		expect(updatedLabel({ fetchedAt: null, tenders: [] }, Language.ENGLISH)).toBeNull();
	});

	it('shows nothing before the list is loaded', () => {
		expect(updatedLabel(null, Language.ENGLISH)).toBeNull();
	});
});
