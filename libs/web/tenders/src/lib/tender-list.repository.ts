import { Injectable, signal } from '@angular/core';
import { TenderList } from '@tender-radar/common/interface';

/**
 * Lets the list continue where the visitor left it to open a tender. Not in `localStorage`,
 * because a new visit loads the list again.
 */
@Injectable({ providedIn: 'root' })
export class TenderListRepository {
	private readonly lastList = signal<TenderList | null>(null);
	private readonly lastOpenedId = signal<string | null>(null);

	readonly list = this.lastList.asReadonly();
	readonly openedId = this.lastOpenedId.asReadonly();

	keepList(list: TenderList): void {
		this.lastList.set(list);
	}

	keepOpenedId(id: string): void {
		this.lastOpenedId.set(id);
	}
}
