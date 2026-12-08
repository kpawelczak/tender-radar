import { InjectionToken } from '@angular/core';

export interface AppConfig {
	/** Address of the API, without a slash at the end. */
	apiUrl: string;
}

export const APP_CONFIG = new InjectionToken<AppConfig>('APP_CONFIG');
