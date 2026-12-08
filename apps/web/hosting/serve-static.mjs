import { readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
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

const appPages = readFileSync(join(import.meta.dirname, 'app-pages.js'), 'utf8');
const handler = runInNewContext(`${appPages}; handler`);

createServer(async ({ url }, response) => {
	// The URL class also removes any `..`, so a request can't leave the folder.
	const { pathname } = new URL(url, 'http://localhost');
	const { uri } = handler({ request: { uri: pathname } });
	try {
		const content = await readFile(join(FILES, uri));
		response.writeHead(200, { 'Content-Type': CONTENT_TYPES[extname(uri)] ?? 'text/plain' });
		response.end(content);
	} catch {
		response.writeHead(404).end();
	}
}).listen(PORT, 'localhost', () => console.log(`Serving the web app on http://localhost:${PORT}`));
