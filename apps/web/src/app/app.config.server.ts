import { ApplicationConfig, mergeApplicationConfig } from '@angular/core';
import { provideServerRendering, withRoutes } from '@angular/ssr';
import { TendersInfra } from '@tender-radar/web/tenders';
import { NEVER } from 'rxjs';
import { appConfig } from './app.config';
import { serverRoutes } from './app.routes.server';

/** The tenders change every day, so the build renders the pages while they still load. */
const loadingTenders: Pick<TendersInfra, 'list' | 'details'> = {
	list: () => NEVER,
	details: () => NEVER,
};

export const serverConfig: ApplicationConfig = mergeApplicationConfig(appConfig, {
	providers: [
		provideServerRendering(withRoutes(serverRoutes)),
		{ provide: TendersInfra, useValue: loadingTenders },
	],
});
