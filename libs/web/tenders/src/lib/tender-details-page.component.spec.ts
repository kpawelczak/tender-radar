import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { tender, tenderScore } from '@tender-radar/common/interface/testing';
import { of } from 'rxjs';
import { TenderDetailsPageComponent } from './tender-details-page.component';
import { TendersInfra } from './tenders.infra';

@Component({ template: '' })
class ListPageComponent {}

function headTag(selector: string): string | null {
	return document.head.querySelector<HTMLMetaElement>(`meta[${selector}]`)?.content ?? null;
}

describe('TenderDetailsPageComponent', () => {
	it('describes the tender in the head, and removes that when the page is left', async () => {
		const opened = tender({
			id: '1',
			title: 'Projekt wału',
			score: tenderScore({ reason: { pl: 'Sam projekt', en: 'Design only' } }),
		});
		const infra: Pick<TendersInfra, 'details'> = { details: () => of(opened) };
		TestBed.configureTestingModule({
			providers: [
				provideRouter([
					{ path: '', component: ListPageComponent },
					{ path: 'tenders/:id', component: TenderDetailsPageComponent },
				]),
				{ provide: TendersInfra, useValue: infra },
			],
		});
		const harness = await RouterTestingHarness.create('/tenders/1');
		expect([
			headTag('name="description"'),
			headTag('property="og:title"'),
			headTag('property="og:description"'),
		]).toEqual(['Design only', 'Projekt wału', 'Design only']);

		await harness.navigateByUrl('/');

		expect([
			headTag('name="description"'),
			headTag('property="og:title"'),
			headTag('property="og:description"'),
		]).toEqual([null, null, null]);
	});
});
