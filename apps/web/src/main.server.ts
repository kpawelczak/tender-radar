import { bootstrapApplication, BootstrapContext } from '@angular/platform-browser';
import { renderApplication } from '@angular/platform-server';
import { PageData } from '@tender-radar/common/interface';
import { PAGE_DATA } from '@tender-radar/web/tenders';
import { AppComponent } from './app/app.component';
import { serverConfig } from './app/app.config.server';

const bootstrap = (context: BootstrapContext) =>
	bootstrapApplication(AppComponent, serverConfig, context);

export default bootstrap;

/**
 * Renders a page with saved data after the build, such as the list or one tender. `document` is the
 * build's `index.server.html`. Only the Polish build is used for this.
 */
export function renderPage(url: string, document: string, data: PageData): Promise<string> {
	return renderApplication(bootstrap, {
		document,
		url,
		platformProviders: [{ provide: PAGE_DATA, useValue: data }],
	});
}
