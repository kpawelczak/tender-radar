import { catchError, map, Observable, of, scan, startWith, switchMap } from 'rxjs';

export interface LoadState<T> {
	/** The last one that was loaded. It stays when a later request fails. */
	content: T | null;
	isLoading: boolean;
	hasFailed: boolean;
}

/** Sends the request at once, and again on every retry. Starts with the content it's given. */
export function load<T>(
	request: () => Observable<T>,
	retries: Observable<void>,
	content: T | null = null,
): Observable<LoadState<T>> {
	const start: LoadState<T> = { content, isLoading: true, hasFailed: false };
	return retries.pipe(
		startWith(undefined),
		switchMap(() =>
			request().pipe(
				map((content): Partial<LoadState<T>> => ({ content, isLoading: false })),
				startWith({ isLoading: true, hasFailed: false }),
				catchError(() => of({ isLoading: false, hasFailed: true })),
			),
		),
		scan((state, change): LoadState<T> => ({ ...state, ...change }), start),
	);
}
