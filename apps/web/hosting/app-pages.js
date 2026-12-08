/**
 * Sends the app's `index.html` for the addresses of its pages, which have no files of their own:
 * the Polish one, or the English one under `/en`. Every other address stays as it is, and a
 * missing file is still an error.
 *
 * CloudFront runs this file as it is, so it can't import or export anything. `serve-static.mjs`
 * runs it too, so the Playwright tests also cover it.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function handler(event) {
	const request = event.request;
	const page = /^(\/en)?(\/tenders\/[^/]+)?\/?$/.exec(request.uri);
	if (page) request.uri = `${page[1] || ''}/index.html`;
	return request;
}
