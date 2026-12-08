import { TedClient } from './ted-client';

type Http = typeof fetch;

function page(notices: unknown[], iterationNextToken?: string): Response {
	return Response.json({ notices, iterationNextToken });
}

function tedClient(
	http: Http,
	wait: (milliseconds: number) => Promise<unknown> = async () => null,
) {
	return new TedClient({ url: 'https://ted.example/search', http, wait });
}

async function readAll(pages: AsyncIterable<unknown[]>): Promise<unknown[][]> {
	const result = [];
	for await (const notices of pages) result.push(notices);
	return result;
}

function sentBody(http: ReturnType<typeof vi.fn<Http>>, call: number): unknown {
	return JSON.parse(String(http.mock.calls[call][1]?.body));
}

describe('TedClient', () => {
	afterEach(() => vi.restoreAllMocks());

	it('sends the query and the fields to the address from the settings', async () => {
		const http = vi.fn<Http>().mockResolvedValueOnce(page([]));

		await readAll(tedClient(http).search('country IN (POL)', ['links', 'title-proc']));

		expect(http).toHaveBeenCalledWith(
			'https://ted.example/search',
			expect.objectContaining({ method: 'POST' }),
		);
		expect(sentBody(http, 0)).toMatchObject({
			query: 'country IN (POL)',
			fields: ['links', 'title-proc'],
		});
	});

	describe('when there are several pages', () => {
		it('asks for the next page with the token of the one before, until a page is empty', async () => {
			const http = vi
				.fn<Http>()
				.mockResolvedValueOnce(page(['a', 'b'], 'token-1'))
				.mockResolvedValueOnce(page(['c'], 'token-2'))
				.mockResolvedValueOnce(page([], 'token-3'));

			const pages = await readAll(tedClient(http).search('query', []));

			expect(pages).toEqual([['a', 'b'], ['c']]);
			expect(http).toHaveBeenCalledTimes(3);
			expect(sentBody(http, 0)).not.toHaveProperty('iterationNextToken');
			expect(sentBody(http, 1)).toMatchObject({ iterationNextToken: 'token-1' });
			expect(sentBody(http, 2)).toMatchObject({ iterationNextToken: 'token-2' });
		});

		it('stops after a page without a token', async () => {
			const http = vi
				.fn<Http>()
				.mockResolvedValueOnce(page(['a'], 'token-1'))
				.mockResolvedValueOnce(page(['b']));

			const pages = await readAll(tedClient(http).search('query', []));

			expect(pages).toEqual([['a'], ['b']]);
			expect(http).toHaveBeenCalledTimes(2);
		});
	});

	describe('when a request fails', () => {
		it.each<{ failure: string; answer: () => Promise<Response> }>([
			{ failure: 'a network error', answer: () => Promise.reject(new TypeError('fetch failed')) },
			{ failure: 'a 408 answer', answer: async () => new Response('', { status: 408 }) },
			{ failure: 'a 429 answer', answer: async () => new Response('', { status: 429 }) },
			{ failure: 'a 500 answer', answer: async () => new Response('', { status: 500 }) },
			{ failure: 'a 503 answer', answer: async () => new Response('', { status: 503 }) },
			{
				failure: 'a page that TED had no time to complete',
				answer: async () => Response.json({ notices: ['incomplete'], timedOut: true }),
			},
			{
				failure: 'an answer without notices',
				answer: async () => Response.json({ results: [] }),
			},
			{ failure: 'an answer that is not JSON', answer: async () => new Response('<html>') },
		])('sends the same request again after $failure', async ({ answer }) => {
			const http = vi
				.fn<Http>()
				.mockResolvedValueOnce(page(['a'], 'token-1'))
				.mockImplementationOnce(answer)
				.mockResolvedValueOnce(page(['b']));

			const pages = await readAll(tedClient(http).search('query', []));

			expect(pages).toEqual([['a'], ['b']]);
			expect(http).toHaveBeenCalledTimes(3);
			expect(sentBody(http, 2)).toEqual(sentBody(http, 1));
		});

		it('gives up on a request that takes too long, and sends it again', async () => {
			const tooLong = new DOMException('Too long', 'TimeoutError');
			vi.spyOn(AbortSignal, 'timeout').mockReturnValueOnce(AbortSignal.abort(tooLong));
			const http = vi.fn<Http>(async (_url, options) => {
				options?.signal?.throwIfAborted();
				return page(['a']);
			});

			const pages = await readAll(tedClient(http).search('query', []));

			expect(pages).toEqual([['a']]);
			expect(http).toHaveBeenCalledTimes(2);
		});

		it('waits longer before each retry, and fails after the last one with the cause', async () => {
			const http = vi.fn<Http>(async () => new Response('Maintenance', { status: 503 }));
			const delays: number[] = [];
			const client = tedClient(http, async (milliseconds) => delays.push(milliseconds));

			const result = readAll(client.search('query', []));

			await expect(result).rejects.toMatchObject({
				message: expect.stringMatching(/^TED failed \d+ times in a row$/),
				cause: new Error('TED answered 503: Maintenance'),
			});
			expect(http).toHaveBeenCalledTimes(delays.length + 1);
			expect(delays[1]).toBeGreaterThan(delays[0]);
			expect(delays[2]).toBeGreaterThan(delays[1]);
		});

		it("fails at once with TED's message when TED rejects the request", async () => {
			const http = vi.fn<Http>(async () => new Response('Unknown field', { status: 400 }));

			const result = readAll(tedClient(http).search('query', []));

			await expect(result).rejects.toThrow('TED answered 400: Unknown field');
			expect(http).toHaveBeenCalledTimes(1);
		});
	});
});
