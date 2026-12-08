import { PrerenderFallback, RenderMode, ServerRoute } from '@angular/ssr';
import { Language } from '@tender-radar/web/core';

/**
 * The folder of the details page without a tender. `app-pages.js` sends the page for every tender,
 * and `tender-radar-stack.ts` uploads it, both by this name.
 */
const ANY_TENDER = 'any';

const polishRoutes: ServerRoute[] = [
	{ path: '', renderMode: RenderMode.Prerender },
	{
		path: 'tenders/:id',
		renderMode: RenderMode.Prerender,
		fallback: PrerenderFallback.None,
		getPrerenderParams: async () => [{ id: ANY_TENDER }],
	},
];

export const serverRoutes: ServerRoute[] =
	$localize.locale === Language.POLISH
		? polishRoutes
		: [{ path: '**', renderMode: RenderMode.Client }];
