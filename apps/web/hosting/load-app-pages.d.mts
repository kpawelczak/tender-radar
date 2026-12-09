export interface PageRequest {
	uri: string;
	querystring: Record<string, { value: string }>;
}

/** The part of CloudFront's KeyValueStore that the rule uses. */
export interface ReadyPages {
	exists(path: string): Promise<boolean>;
}

export type AppPages = (event: { request: PageRequest }) => Promise<PageRequest>;

export function loadAppPages(readyPages: ReadyPages): AppPages;
