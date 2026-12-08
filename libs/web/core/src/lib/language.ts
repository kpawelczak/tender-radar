import { inject, InjectionToken, LOCALE_ID } from '@angular/core';

/** The same codes as in `Translated`. */
export enum Language {
	POLISH = 'pl',
	ENGLISH = 'en',
}

/** Every language has its own build, so it never changes while the app is open. */
export const LANGUAGE = new InjectionToken<Language>('LANGUAGE', {
	factory: () => (inject(LOCALE_ID) === Language.POLISH ? Language.POLISH : Language.ENGLISH),
});
