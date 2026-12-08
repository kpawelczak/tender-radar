import { provideHttpClient } from '@angular/common/http';
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { APP_CONFIG } from '@tender-radar/web/core';
import { appRoutes } from './app.routes';
import { environment } from './environment';

export const appConfig: ApplicationConfig = {
	providers: [
		provideBrowserGlobalErrorListeners(),
		provideHttpClient(),
		provideRouter(appRoutes),
		{ provide: APP_CONFIG, useValue: environment },
	],
};
