import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

interface PageRequest {
	uri: string;
	querystring: Record<string, { value: string }>;
}

type Handler = (event: { request: PageRequest }) => Promise<PageRequest>;

// CloudFront needs a file without exports, so it can't be imported. A script can't import either,
// so the import of `cloudfront` becomes a variable, with no ready pages.
const appPages = readFileSync('apps/web/hosting/app-pages.js', 'utf8');
const handler: Handler = runInNewContext(
	`${appPages.replace("import cf from 'cloudfront';", '')}; handler`,
	{ cf: { kvs: () => ({ exists: async () => false }) } },
);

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
