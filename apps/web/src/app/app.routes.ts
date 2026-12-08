import { Routes } from '@angular/router';
import { TenderDetailsPageComponent, TenderListPageComponent } from '@tender-radar/web/tenders';

export const appRoutes: Routes = [
	{ path: '', component: TenderListPageComponent, title: 'Tender Radar' },
	{ path: 'tenders/:id', component: TenderDetailsPageComponent, title: 'Tender Radar' },
];
