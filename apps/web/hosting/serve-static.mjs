import { readFileSync } from 'node:fs';
import { access, readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join } from 'node:path';
import { runInNewContext } from 'node:vm';

/** Serves the production build the way CloudFront does, for the Playwright tests. */
const PORT = 4300;
const FILES = join(import.meta.dirname, '../../../dist/apps/web/browser');
const CONTENT_TYPES = {
	'.css': 'text/css',
	'.html': 'text/html; charset=utf-8',
	'.js': 'text/javascript',
};

// CloudFront's KeyValueStore has the paths of the ready pages. Here, they are the files in the folder.
const cloudfront = {
	kvs: () => ({
		exists: (path) =>
			access(join(FILES, 'ready', path)).then(
				() => true,
				() => false,
			),
	}),
};
// A script can't import, so the import of `cloudfront` becomes a variable.
const appPages = readFileSync(join(import.meta.dirname, 'app-pages.js'), 'utf8');
const handler = runInNewContext(
	`${appPages.replace("import cf from 'cloudfront';", '')}; handler`,
	{
		cf: cloudfront,
	},
);

createServer(async ({ url }, response) => {
	// The URL class also removes any `..`, so a request can't leave the folder.
	const { pathname, searchParams } = new URL(url, 'http://localhost');
	const querystring = Object.fromEntries(
		[...searchParams].map(([name, value]) => [name, { value }]),
	);
	const { uri } = await handler({ request: { uri: pathname, querystring } });
	try {
		const content = await readFile(join(FILES, uri));
		response.writeHead(200, { 'Content-Type': CONTENT_TYPES[extname(uri)] ?? 'text/plain' });
		response.end(content);
	} catch {
		response.writeHead(404).end();
	}
}).listen(PORT, 'localhost', () => console.log(`Serving the web app on http://localhost:${PORT}`));
