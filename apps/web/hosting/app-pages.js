/**
 * Sends the files of the app's pages for their addresses. The Polish list and details are rendered
 * during the build, and every tender gets the same details page without a tender. Under `/en`, the
 * browser renders everything. Every other address stays as it is, and a missing file is still an
 * error.
 *
 * CloudFront runs this file as it is, so it can't import or export anything. `serve-static.mjs`
 * runs it too, so the Playwright tests also cover it.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function handler(event) {
	const request = event.request;
	const page = /^(\/en)?(\/tenders\/[^/]+)?\/?$/.exec(request.uri);
	if (!page) return request;

	const isEnglish = page[1];
	const isTender = page[2];
	if (isEnglish) request.uri = '/en/index.csr.html';
	else request.uri = isTender ? '/tenders/any/index.html' : '/index.html';
	return request;
}
