import { provideHttpClient } from '@angular/common/http';
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideClientHydration, withI18nSupport } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { APP_CONFIG } from '@tender-radar/web/core';
import { appRoutes } from './app.routes';
import { environment } from './environment';

export const appConfig: ApplicationConfig = {
	providers: [
		provideBrowserGlobalErrorListeners(),
		provideClientHydration(withI18nSupport()),
		provideHttpClient(),
		provideRouter(appRoutes),
		{ provide: APP_CONFIG, useValue: environment },
	],
};
