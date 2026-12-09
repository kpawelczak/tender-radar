import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable, StateKey, TransferState } from '@angular/core';
import { TenderDetails, TenderList } from '@tender-radar/common/interface';
import { APP_CONFIG } from '@tender-radar/web/core';
import { catchError, concat, Observable, of } from 'rxjs';
import { READY_LIST, READY_TENDER } from './ready-page';

/** What the API answers for an ID that can't exist, and for one that doesn't. */
const NO_TENDER_STATUSES = [400, 404];

@Injectable({ providedIn: 'root' })
export class TendersInfra {
	private readonly http = inject(HttpClient);
	private readonly config = inject(APP_CONFIG);
	private readonly transferState = inject(TransferState);

	/** Starts with the list in a page rendered ahead, if there is one. */
	list(): Observable<TenderList> {
		const current = this.http.get<TenderList>(`${this.config.apiUrl}/tenders`);
		const ready = this.takeReady(READY_LIST);
		return ready ? concat(of(ready), current) : current;
	}

	/** Null when there is no tender with this ID. Starts with the tender in a page rendered ahead. */
	details(id: string): Observable<TenderDetails | null> {
		const url = `${this.config.apiUrl}/tenders/${encodeURIComponent(id)}`;
		const current = this.http.get<TenderDetails>(url).pipe(
			catchError((error: HttpErrorResponse) => {
				if (NO_TENDER_STATUSES.includes(error.status)) return of(null);
				throw error;
			}),
		);
		const ready = this.takeReady(READY_TENDER);
		return ready?.id === id ? concat(of(ready), current) : current;
	}

	/** Only the first request of a page uses it. Later ones, and a retry, load the current data. */
	private takeReady<T>(key: StateKey<T>): T | null {
		const ready = this.transferState.get(key, null);
		this.transferState.remove(key);
		return ready;
	}
}
