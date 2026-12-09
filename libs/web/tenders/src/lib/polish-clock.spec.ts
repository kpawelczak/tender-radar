import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HAS_STARTED } from './has-started';
import { polishClock } from './polish-clock';

describe('polishClock', () => {
	afterEach(() => vi.useRealTimers());

	it('gives no time until the app has started, then the time in Poland', () => {
		vi.useFakeTimers({ now: new Date('2026-12-08T08:59:30Z'), toFake: ['Date'] });
		const hasStarted = signal(false);
		TestBed.configureTestingModule({ providers: [{ provide: HAS_STARTED, useValue: hasStarted }] });
		const clock = TestBed.runInInjectionContext(() => polishClock());
		expect(clock()).toBeNull();

		hasStarted.set(true);

		expect(clock()).toEqual({ date: '2026-12-08', time: '09:59:30' });
	});

	it('moves on every minute while the page stays open', () => {
		vi.useFakeTimers({
			now: new Date('2026-12-08T22:59:30Z'),
			toFake: ['Date', 'setInterval', 'clearInterval'],
		});
		TestBed.configureTestingModule({
			providers: [{ provide: HAS_STARTED, useValue: signal(true) }],
		});
		const clock = TestBed.runInInjectionContext(() => polishClock());
		expect(clock()).toEqual({ date: '2026-12-08', time: '23:59:30' });

		vi.advanceTimersByTime(60_000);

		expect(clock()).toEqual({ date: '2026-12-09', time: '00:00:30' });
	});
});
