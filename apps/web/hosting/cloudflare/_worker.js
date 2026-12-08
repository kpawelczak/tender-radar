/**
 * Gives the site on AWS a readable address for free. Cloudflare Pages runs this for every request
 * and answers with what CloudFront sends. It has no files of its own, so it changes only when this
 * script does.
 */
export default {
	async fetch(request, { SITE_URL }) {
		if (!SITE_URL) return new Response('The setting SITE_URL is missing', { status: 500 });

		const { pathname, search } = new URL(request.url);
		const address = new URL(SITE_URL);
		// Set one by one, because a path that starts with // would otherwise name another host.
		address.pathname = pathname;
		address.search = search;
		return fetch(new Request(address, request), { redirect: 'manual' });
	},
};
