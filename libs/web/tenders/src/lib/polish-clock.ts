import { Signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { PolishTime, toPolishTime } from '@tender-radar/common/utils';
import { interval, map } from 'rxjs';

const INTERVAL_MS = 60_000;

/** Moves on while the page stays open, so a tender closes on time. */
export function polishClock(): Signal<PolishTime> {
	return toSignal(interval(INTERVAL_MS).pipe(map(() => toPolishTime(new Date()))), {
		initialValue: toPolishTime(new Date()),
	});
}
