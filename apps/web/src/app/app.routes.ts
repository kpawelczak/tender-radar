import { Routes } from '@angular/router';
import { APP_NAME } from '@tender-radar/web/core';
import { TenderDetailsPageComponent, TenderListPageComponent } from '@tender-radar/web/tenders';

export const appRoutes: Routes = [
	{ path: '', component: TenderListPageComponent, title: APP_NAME },
	{ path: 'tenders/:id', component: TenderDetailsPageComponent, title: APP_NAME },
];
