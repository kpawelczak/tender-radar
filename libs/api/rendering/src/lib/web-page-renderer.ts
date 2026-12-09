import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { PageData } from '@tender-radar/common/interface';
import { PageRenderer } from './render-pages';

/** `renderPage` in the web app's `main.server.ts`. */
type RenderPage = (url: string, document: string, data: PageData) => Promise<string>;

/**
 * Renders with the server build of the web app. The backend never imports the web app's code, so
 * the build is loaded from its folder when the job runs.
 */
export class WebPageRenderer implements PageRenderer {
	private constructor(
		private readonly renderPage: RenderPage,
		private readonly document: string,
	) {}

	/** `folder` has the Polish server build, such as `dist/apps/web/server`. */
	static async load(folder: string): Promise<WebPageRenderer> {
		const load = (file: string) => import(pathToFileURL(join(folder, file)).href);
		// They set up what Angular needs in Node.js, such as `$localize`.
		await load('polyfills.server.mjs');
		const { renderPage }: { renderPage: RenderPage } = await load('main.server.mjs');
		const document = await readFile(join(folder, 'index.server.html'), 'utf8');
		return new WebPageRenderer(renderPage, document);
	}

	render(url: string, data: PageData): Promise<string> {
		return this.renderPage(url, this.document, data);
	}
}
