import { loadAppPages, PageRequest } from './load-app-pages.mjs';

/** The rule, with a store that has the ready pages at `paths`. */
function withReadyPages(...paths: string[]) {
	const ready = new Set(paths);
	return loadAppPages({ exists: async (path) => ready.has(path) });
}

function request(uri: string, query: Record<string, string> = {}): { request: PageRequest } {
	const querystring = Object.fromEntries(
		Object.entries(query).map(([name, value]) => [name, { value }]),
	);
	return { request: { uri, querystring } };
}

const handler = loadAppPages({ exists: async () => false });

describe('The CloudFront rule for the pages', () => {
	it.each([
		{ address: '/', file: '/index.html' },
		{ address: '/tenders/123', file: '/tenders/any/index.html' },
		{ address: '/tenders/123/', file: '/tenders/any/index.html' },
		{ address: '/en', file: '/en/index.csr.html' },
		{ address: '/en/', file: '/en/index.csr.html' },
		{ address: '/en/tenders/123', file: '/en/index.csr.html' },
		{ address: '/en/tenders/123/', file: '/en/index.csr.html' },
	])('sends $file for $address', async ({ address, file }) => {
		const request = await handler({ request: { uri: address, querystring: {} } });

		expect(request.uri).toBe(file);
	});

	it.each([
		'/main.js',
		'/en/main.js',
		'/api/tenders/123',
		'/tenders',
		'/tenders/123/lots',
		'/en/tenders',
		'/english',
		'/de/tenders/123',
	])('leaves %s as it is', async (address) => {
		const request = await handler({ request: { uri: address, querystring: {} } });

		expect(request.uri).toBe(address);
	});
});

describe('The CloudFront rule for the ready pages', () => {
	it('sends the ready list for the list without filters', async () => {
		const handler = withReadyPages('index.html');

		const { uri } = await handler(request('/'));

		expect(uri).toBe('/ready/index.html');
	});

	it('sends the empty list page for the list with filters, so the whole list never shows first', async () => {
		const handler = withReadyPages('index.html');

		const { uri } = await handler(request('/', { sort: 'deadline' }));

		expect(uri).toBe('/index.html');
	});

	it.each(['/tenders/123', '/tenders/123/'])(
		'sends the ready page of the tender for %s',
		async (address) => {
			const handler = withReadyPages('tenders/123/index.html');

			const { uri } = await handler(request(address));

			expect(uri).toBe('/ready/tenders/123/index.html');
		},
	);

	it('sends the empty details page for a tender without a ready page', async () => {
		const handler = withReadyPages('index.html', 'tenders/123/index.html');

		const { uri } = await handler(request('/tenders/456'));

		expect(uri).toBe('/tenders/any/index.html');
	});

	it.each([
		{
			name: 'fails',
			exists: () => Promise.reject(new Error('The store is not ready')),
		},
		{
			name: 'throws before it starts',
			exists: () => {
				throw new Error('The key is too long');
			},
		},
	])('sends the empty pages when the lookup $name', async ({ exists }) => {
		const handler = loadAppPages({ exists });

		const list = await handler(request('/'));
		const details = await handler(request('/tenders/123'));

		expect([list.uri, details.uri]).toEqual(['/index.html', '/tenders/any/index.html']);
	});

	it('never looks up an English address, which the browser renders', async () => {
		const exists = vi.fn(async () => true);
		const handler = loadAppPages({ exists });

		const { uri } = await handler(request('/en/tenders/123'));

		expect(uri).toBe('/en/index.csr.html');
		expect(exists).not.toHaveBeenCalled();
	});
});
