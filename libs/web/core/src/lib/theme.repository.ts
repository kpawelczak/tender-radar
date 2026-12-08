import { computed, DOCUMENT, inject, Injectable, signal } from '@angular/core';

export enum Theme {
	DARK = 'dark',
	LIGHT = 'light',
}

/** The script in `index.html` reads the same key. */
const STORAGE_KEY = 'theme';

/** Starts with the theme that `index.html` picked before the first paint. */
@Injectable({ providedIn: 'root' })
export class ThemeRepository {
	private readonly page = inject(DOCUMENT).documentElement;
	private readonly current = signal(
		this.page.dataset['theme'] === Theme.LIGHT ? Theme.LIGHT : Theme.DARK,
	);

	readonly theme = this.current.asReadonly();
	/** The one that `toggle` switches to. */
	readonly otherTheme = computed(() => (this.current() === Theme.DARK ? Theme.LIGHT : Theme.DARK));

	toggle(): void {
		const theme = this.otherTheme();
		this.current.set(theme);
		this.page.dataset['theme'] = theme;
		localStorage.setItem(STORAGE_KEY, theme);
	}
}
