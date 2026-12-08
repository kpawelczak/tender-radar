import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { TenderList } from '@tender-radar/common/interface';
import { APP_CONFIG } from '@tender-radar/web/core';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class TendersInfra {
	private readonly http = inject(HttpClient);
	private readonly config = inject(APP_CONFIG);

	list(): Observable<TenderList> {
		return this.http.get<TenderList>(`${this.config.apiUrl}/tenders`);
	}
}
