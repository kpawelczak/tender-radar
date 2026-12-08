/** One procurement procedure, as its latest notice describes it. */
export interface Tender {
	/** TED's procedure identifier. It stays the same when a correction is published. */
	id: string;
	/** The latest notice's number, such as `851976-2026`. Every correction gets a new one. */
	publicationNumber: string;
	/** `YYYY-MM-DD` */
	publishedOn: string;
	link: string;
	title: string;
	buyers: string[];
	description: string | null;
	/** CPV codes, the main one first. */
	categories: string[];
	lots: TenderLot[];
	deadline: TenderDeadline | null;
	place: TenderPlace;
	/** Missing until the tender is scored. */
	score?: TenderScore;
	/** Its score was removed because the content changed, and there is no new one yet. */
	hadScore?: true;
}

/** Everything the API shows about one tender. */
export type TenderDetails = Omit<Tender, 'hadScore'>;

/** What a list needs, without the long texts. */
export interface TenderListItem extends Omit<
	TenderDetails,
	'description' | 'lots' | 'categories' | 'score'
> {
	score?: TenderListScore;
}

export interface TenderList {
	/** When the last fetch from TED finished, in ISO 8601. Null before the first one. */
	fetchedAt: string | null;
	/** In any order. */
	tenders: TenderListItem[];
}

/** How well the tender fits the office, as Claude suggests. */
export interface TenderScore {
	/** From 0 to 100. */
	value: number;
	reason: Translated<string>;
	/** What the notice asks of a bidder, the most important first. May be empty. */
	requirements: Translated<string[]>;
	/** The Claude model, such as `claude-sonnet-5-5`. */
	model: string;
	/** The version of the prompt and the office profile together. */
	version: number;
}

export type TenderListScore = Omit<TenderScore, 'requirements'>;

/** The same content in both languages of the app. */
export interface Translated<T> {
	pl: T;
	en: T;
}

/** A part of a tender that can be bid on separately. A tender that isn't divided has one. */
export interface TenderLot {
	title: string;
	description: string | null;
}

/** The last moment to send a bid, or a request to participate. In Polish time. */
export interface TenderDeadline {
	/** `YYYY-MM-DD` */
	date: string;
	/** `HH:mm:ss` */
	time: string | null;
}

/** Where the work is done, which is often not where the buyer is. */
export interface TenderPlace {
	cities: string[];
	/** NUTS codes, such as `PL22A`. */
	regions: string[];
}
