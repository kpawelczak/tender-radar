import { computed, inject, Signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { PolishTime, toPolishTime } from '@tender-radar/common/utils';
import { HAS_STARTED } from '@tender-radar/web/core';
import { interval, map } from 'rxjs';

const INTERVAL_MS = 60_000;

/**
 * Moves on while the page stays open, so a tender closes on time. Null until the app has started,
 * because a page rendered ahead holds only saved data, and the browser's first render has to match
 * it.
 */
export function polishClock(): Signal<PolishTime | null> {
	const hasStarted = inject(HAS_STARTED);
	const now = toSignal(interval(INTERVAL_MS).pipe(map(() => toPolishTime(new Date()))), {
		initialValue: toPolishTime(new Date()),
	});
	return computed(() => (hasStarted() ? now() : null));
}
