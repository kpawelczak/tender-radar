import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { IS_SERVER } from '@tender-radar/web/core';
import { HAS_STARTED } from './has-started';

@Component({ template: '' })
class PageComponent {}

describe('HAS_STARTED', () => {
	it('is false in the first render in the browser, and true after it', async () => {
		const hasStarted = TestBed.inject(HAS_STARTED);
		const fixture = TestBed.createComponent(PageComponent);
		expect(hasStarted()).toBe(false);

		await fixture.whenStable();

		expect(hasStarted()).toBe(true);
	});

	it('stays false while a page is rendered ahead', async () => {
		TestBed.configureTestingModule({ providers: [{ provide: IS_SERVER, useValue: true }] });
		const hasStarted = TestBed.inject(HAS_STARTED);
		const fixture = TestBed.createComponent(PageComponent);

		await fixture.whenStable();

		expect(hasStarted()).toBe(false);
	});
});
