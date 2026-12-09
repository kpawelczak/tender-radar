import { NEVER, Observable, of, Subject, throwError } from 'rxjs';
import { load, LoadState } from './load-state';

describe('load', () => {
	it('keeps the last content when a later request fails', () => {
		const retries = new Subject<void>();
		const request = vi
			.fn<() => Observable<string>>()
			.mockReturnValueOnce(of('tenders'))
			.mockReturnValueOnce(throwError(() => new Error('offline')));
		const states: LoadState<string>[] = [];
		load(request, retries).subscribe((state) => states.push(state));
		expect(states.at(-1)).toEqual({ content: 'tenders', isLoading: false, hasFailed: false });

		retries.next();

		expect(states.at(-1)).toEqual({ content: 'tenders', isLoading: false, hasFailed: true });
	});

	it('keeps the content it starts with when the first request fails', () => {
		const request = () => throwError(() => new Error('offline'));
		const states: LoadState<string>[] = [];

		load<string>(request, NEVER, 'saved tenders').subscribe((state) => states.push(state));

		expect(states.at(-1)).toEqual({ content: 'saved tenders', isLoading: false, hasFailed: true });
	});

	it('clears the error as soon as a retry starts', () => {
		const retries = new Subject<void>();
		const request = vi
			.fn<() => Observable<string>>()
			.mockReturnValueOnce(throwError(() => new Error('offline')))
			.mockReturnValueOnce(NEVER);
		const states: LoadState<string>[] = [];
		load(request, retries).subscribe((state) => states.push(state));
		expect(states.at(-1)).toEqual({ content: null, isLoading: false, hasFailed: true });

		retries.next();

		expect(states.at(-1)).toEqual({ content: null, isLoading: true, hasFailed: false });
	});

	it('drops the request before a new retry', () => {
		const retries = new Subject<void>();
		const first = new Subject<string>();
		const second = new Subject<string>();
		const request = vi
			.fn<() => Observable<string>>()
			.mockReturnValueOnce(first)
			.mockReturnValueOnce(second);
		const states: LoadState<string>[] = [];
		load(request, retries).subscribe((state) => states.push(state));

		retries.next();
		second.next('new tenders');
		first.next('old tenders');

		expect(states.at(-1)).toEqual({ content: 'new tenders', isLoading: false, hasFailed: false });
	});
});
