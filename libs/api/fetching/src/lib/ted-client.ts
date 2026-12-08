import { z } from 'zod';

const PAGE_SIZE = 250;
const TIMEOUT_MS = 30_000;
const MAX_ATTEMPTS = 4;
const FIRST_RETRY_DELAY_MS = 1_000;

const pageSchema = z.object({
	notices: z.array(z.unknown()),
	iterationNextToken: z.string().nullish(),
	/** TED ran out of time, so the page may be incomplete. */
	timedOut: z.boolean().optional(),
});

type Page = z.infer<typeof pageSchema>;

/** TED refused the request, and would refuse it again. */
class RejectedRequestError extends Error {}

export interface TedClientOptions {
	url: string;
	http: typeof fetch;
	wait: (milliseconds: number) => Promise<unknown>;
}

export class TedClient {
	constructor(private readonly options: TedClientOptions) {}

	/** Yields the matching notices page by page. Throws when a page still fails after its retries. */
	async *search(query: string, fields: readonly string[]): AsyncGenerator<unknown[]> {
		let token: string | null | undefined;
		do {
			const page = await this.loadPage({
				query,
				fields,
				limit: PAGE_SIZE,
				scope: 'ALL',
				paginationMode: 'ITERATION',
				iterationNextToken: token ?? undefined,
			});
			// The last page has a token too. Only the empty one after it ends the search.
			if (!page.notices.length) return;
			yield page.notices;
			token = page.iterationNextToken;
		} while (token);
	}

	private async loadPage(request: object): Promise<Page> {
		for (let attempt = 1; ; attempt++) {
			try {
				return await this.send(request);
			} catch (error) {
				if (error instanceof RejectedRequestError) throw error;
				if (attempt === MAX_ATTEMPTS) {
					throw new Error(`TED failed ${MAX_ATTEMPTS} times in a row`, { cause: error });
				}
				await this.options.wait(FIRST_RETRY_DELAY_MS * 2 ** (attempt - 1));
			}
		}
	}

	private async send(request: object): Promise<Page> {
		const response = await this.options.http(this.options.url, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(request),
			signal: AbortSignal.timeout(TIMEOUT_MS),
		});
		if (!response.ok) {
			const message = `TED answered ${response.status}: ${(await response.text()).slice(0, 500)}`;
			throw isTemporary(response.status) ? new Error(message) : new RejectedRequestError(message);
		}
		const page = pageSchema.parse(await response.json());
		if (page.timedOut) throw new Error('TED ran out of time during the search');
		return page;
	}
}

function isTemporary(status: number): boolean {
	return status >= 500 || status === 429 || status === 408;
}
