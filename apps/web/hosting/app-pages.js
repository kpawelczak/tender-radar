/**
 * Sends the files of the app's pages for their addresses. Under `/en`, the browser renders
 * everything. The Polish list and every listed tender also have a page rendered with the saved
 * tenders, in the folder `ready`, and the KeyValueStore has the path of each one. Without one, a
 * page gets the empty one from the build, and the browser loads the tenders. So does the list with
 * filters in its address, so that the unfiltered list never shows first. Every other address stays
 * as it is, and a missing file is still an error.
 *
 * CloudFront runs this file as it is, so it can't import anything but `cloudfront`, or export
 * anything. Its engine supports less syntax than Node.js, and one mistake takes every page down.
 * `serve-static.mjs` runs the file too, so the Playwright tests cover what it does, but not whether
 * CloudFront can run it.
 */
import cf from 'cloudfront';

const readyPages = cf.kvs();

// eslint-disable-next-line @typescript-eslint/no-unused-vars
async function handler(event) {
	const request = event.request;
	const page = /^(\/en)?(?:\/tenders\/([^/]+))?\/?$/.exec(request.uri);
	if (!page) return request;

	const isEnglish = page[1];
	const tenderId = page[2];
	if (isEnglish) {
		request.uri = '/en/index.csr.html';
		return request;
	}

	const ready = tenderId ? 'tenders/' + tenderId + '/index.html' : 'index.html';
	const hasFilters = !tenderId && Object.keys(request.querystring).length > 0;
	if (!hasFilters && (await isReady(ready))) request.uri = '/ready/' + ready;
	else request.uri = tenderId ? '/tenders/any/index.html' : '/index.html';
	return request;
}

/** A failed lookup, such as of a key that is too long, gets the empty page, which works too. */
function isReady(path) {
	// The promise also catches an error that is thrown before the lookup starts.
	return new Promise(function (resolve) {
		resolve(readyPages.exists(path));
	}).catch(function () {
		return false;
	});
}
