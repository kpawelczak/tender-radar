import { TestBed } from '@angular/core/testing';
import { StartPageComponent } from './start-page.component';

describe('StartPageComponent', () => {
	it('shows the name of the app', async () => {
		const fixture = TestBed.createComponent(StartPageComponent);

		await fixture.whenStable();

		const element: HTMLElement = fixture.nativeElement;
		expect(element.querySelector('[data-testid="title"]')?.textContent).toBe('Tender Radar');
	});
});
