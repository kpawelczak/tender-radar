import { TenderDetails, TenderList } from './tender';

/** The saved data that a page is rendered ahead with: the list for the list, a tender for its page. */
export interface PageData {
	list?: TenderList;
	tender?: TenderDetails;
}
