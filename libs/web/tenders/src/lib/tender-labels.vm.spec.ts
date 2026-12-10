import { Language } from '@tender-radar/web/core';
import { DeadlineStatus, toDeadlineLabel } from './tender-labels.vm';

describe('toDeadlineLabel', () => {
	describe('before the app has started', () => {
		it.each([
			{
				name: 'an open deadline',
				deadline: { date: '2027-01-11', time: '10:00:00' },
				date: '11 Jan 2027',
			},
			{
				name: 'a deadline that has already passed',
				deadline: { date: '2020-01-10', time: null },
				date: '10 Jan 2020',
			},
		])('shows only the date of $name', ({ deadline, date }) => {
			const label = toDeadlineLabel(deadline, null, Language.ENGLISH);

			expect(label).toEqual({
				status: DeadlineStatus.NOT_COUNTED,
				daysLeft: 0,
				date,
				isUrgent: false,
			});
		});

		it('says that there is no deadline when the notice gives none', () => {
			const label = toDeadlineLabel(null, null, Language.ENGLISH);

			expect(label).toEqual({
				status: DeadlineStatus.NOT_GIVEN,
				daysLeft: 0,
				date: null,
				isUrgent: false,
			});
		});
	});
});
