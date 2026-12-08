import { isPlatformServer } from '@angular/common';
import { inject, InjectionToken, PLATFORM_ID } from '@angular/core';

/**
 * True when the page is rendered before a visitor opens it. Its address has no filters or tender
 * yet, and nothing in it works until the app starts in the browser.
 */
export const IS_SERVER = new InjectionToken<boolean>('IS_SERVER', {
	factory: () => isPlatformServer(inject(PLATFORM_ID)),
});
