import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { TenderDetails, TenderList } from '@tender-radar/common/interface';
import { APP_CONFIG } from '@tender-radar/web/core';
import { catchError, Observable, of } from 'rxjs';

/** What the API answers for an ID that can't exist, and for one that doesn't. */
const NO_TENDER_STATUSES = [400, 404];

@Injectable({ providedIn: 'root' })
export class TendersInfra {
	private readonly http = inject(HttpClient);
	private readonly config = inject(APP_CONFIG);

	list(): Observable<TenderList> {
		return this.http.get<TenderList>(`${this.config.apiUrl}/tenders`);
	}

	/** Null when there is no tender with this ID. */
	details(id: string): Observable<TenderDetails | null> {
		const url = `${this.config.apiUrl}/tenders/${encodeURIComponent(id)}`;
		return this.http.get<TenderDetails>(url).pipe(
			catchError((error: HttpErrorResponse) => {
				if (NO_TENDER_STATUSES.includes(error.status)) return of(null);
				throw error;
			}),
		);
	}
}
