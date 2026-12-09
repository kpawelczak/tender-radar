import { afterNextRender, inject, InjectionToken, Signal, signal } from '@angular/core';
import { IS_SERVER } from '@tender-radar/web/core';

/**
 * False while a page is rendered ahead and in the browser's first render, which has to match that
 * HTML. True once the app has rendered in the browser. What depends on the time or the visitor,
 * such as days left and marks, waits for it.
 */
export const HAS_STARTED = new InjectionToken<Signal<boolean>>('HAS_STARTED', {
	providedIn: 'root',
	factory: () => {
		const hasStarted = signal(false);
		if (!inject(IS_SERVER)) afterNextRender(() => hasStarted.set(true));
		return hasStarted.asReadonly();
	},
});
