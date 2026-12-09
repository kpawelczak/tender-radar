import { TestBed } from '@angular/core/testing';
import { Theme, ThemeRepository } from './theme.repository';

describe('ThemeRepository', () => {
	beforeEach(() => localStorage.clear());

	it.each([
		{ current: Theme.DARK, chosen: Theme.LIGHT },
		{ current: Theme.LIGHT, chosen: Theme.DARK },
	])('saves $chosen for the next visit after a switch from $current', ({ current, chosen }) => {
		document.documentElement.dataset['theme'] = current;

		TestBed.inject(ThemeRepository).toggle();

		// The script in index.html reads this key, so a rename must fail here.
		expect(localStorage.getItem('theme')).toBe(chosen);
	});
});
