import { inject, Injectable, TransferState } from '@angular/core';
import { TenderDetails, TenderList } from '@tender-radar/common/interface';
import { NEVER, Observable, of } from 'rxjs';
import { PAGE_DATA, READY_LIST, READY_TENDER } from './ready-page';
import { TendersInfra } from './tenders.infra';

/**
 * Takes the place of `TendersInfra` on the server, which never calls the API. It gives the data a
 * page is rendered with, and puts it in the page for the browser. Without data, the page is
 * rendered while it loads, as the build does.
 */
@Injectable()
export class ReadyTendersInfra implements Pick<TendersInfra, 'list' | 'details'> {
	private readonly page = inject(PAGE_DATA, { optional: true });
	private readonly transferState = inject(TransferState);

	list(): Observable<TenderList> {
		const list = this.page?.list;
		if (!list) return NEVER;
		this.transferState.set(READY_LIST, list);
		return of(list);
	}

	details(id: string): Observable<TenderDetails | null> {
		const tender = this.page?.tender;
		if (tender?.id !== id) return NEVER;
		this.transferState.set(READY_TENDER, tender);
		return of(tender);
	}
}
