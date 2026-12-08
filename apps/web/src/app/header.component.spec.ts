import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HeaderComponent } from './header.component';

describe('HeaderComponent', () => {
	beforeEach(() => {
		localStorage.clear();
		TestBed.configureTestingModule({ providers: [provideRouter([])] });
	});

	it('switches to the other theme and back', async () => {
		document.documentElement.dataset['theme'] = 'light';
		const fixture = TestBed.createComponent(HeaderComponent);
		await fixture.whenStable();
		const element: HTMLElement = fixture.nativeElement;
		const button = element.querySelector<HTMLButtonElement>('[data-testid="theme-switch"]');

		button?.click();
		await fixture.whenStable();

		expect(document.documentElement.dataset['theme']).toBe('dark');
		expect(button?.getAttribute('aria-label')).toBe('Switch to the light theme');

		button?.click();
		await fixture.whenStable();

		expect(document.documentElement.dataset['theme']).toBe('light');
		expect(button?.getAttribute('aria-label')).toBe('Switch to the dark theme');
	});
});
