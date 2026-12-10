import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';

/**
 * Runs `app-pages.js` outside CloudFront, with `readyPages` in place of the KeyValueStore. The file
 * can't be imported, because CloudFront needs it without exports. It can't import either, as a
 * script, so its import of `cloudfront` becomes a variable.
 */
export function loadAppPages(readyPages) {
	const code = readFileSync(join(import.meta.dirname, 'app-pages.js'), 'utf8');
	return runInNewContext(`${code.replace("import cf from 'cloudfront';", '')}; handler`, {
		cf: { kvs: () => readyPages },
	});
}
