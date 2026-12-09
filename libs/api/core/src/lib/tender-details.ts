import { Tender, TenderDetails } from '@tender-radar/common/interface';

/** TED's procedure identifiers are UUIDs. */
export const TENDER_ID = /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/;

/** What a visitor sees of a saved tender, in the API and in its page. */
export function toTenderDetails({ hadScore, ...details }: Tender): TenderDetails {
	return details;
}
