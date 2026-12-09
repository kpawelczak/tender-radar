import { InjectionToken, makeStateKey } from '@angular/core';
import { PageData, TenderDetails, TenderList } from '@tender-radar/common/interface';

/** The saved data of a page that is rendered ahead. Only the server provides it. */
export const PAGE_DATA = new InjectionToken<PageData>('PAGE_DATA');

/**
 * The page carries the data it was rendered with, so the browser's first render shows the same
 * tenders as its HTML. Then the browser loads the current data.
 */
export const READY_LIST = makeStateKey<TenderList>('readyList');
export const READY_TENDER = makeStateKey<TenderDetails>('readyTender');
