import { DOCUMENT, inject, Injectable } from '@angular/core';

export enum Theme {
	DARK = 'dark',
	LIGHT = 'light',
}

/** The script in `index.html` reads the same key. */
const STORAGE_KEY = 'theme';

/**
 * The current theme is only on `<html>`, where the script in `index.html` sets it before the first
 * paint. CSS shows what differs between the themes, so a page can be rendered without knowing it.
 */
@Injectable({ providedIn: 'root' })
export class ThemeRepository {
	private readonly page = inject(DOCUMENT).documentElement;

	toggle(): void {
		const theme = this.page.dataset['theme'] === Theme.LIGHT ? Theme.DARK : Theme.LIGHT;
		this.page.dataset['theme'] = theme;
		localStorage.setItem(STORAGE_KEY, theme);
	}
}
