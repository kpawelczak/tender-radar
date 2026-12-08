import { TestBed } from '@angular/core/testing';
import { StartPageComponent } from './start-page.component';

describe('StartPageComponent', () => {
	it('shows the name of the app as the heading', async () => {
		const fixture = TestBed.createComponent(StartPageComponent);
		await fixture.whenStable();

		const page: HTMLElement = fixture.nativeElement;
		expect(page.querySelector('h1')?.textContent).toBe('Tender Radar');
	});
});
