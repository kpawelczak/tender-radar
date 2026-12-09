import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { tender } from '@tender-radar/common/interface/testing';
import { APP_CONFIG, AppConfig } from '@tender-radar/web/core';
import { TendersInfra } from './tenders.infra';

const CONFIG: AppConfig = { apiUrl: '/test-api' };

describe('TendersInfra', () => {
	beforeEach(() =>
		TestBed.configureTestingModule({
			providers: [
				provideHttpClient(),
				provideHttpClientTesting(),
				{ provide: APP_CONFIG, useValue: CONFIG },
			],
		}),
	);

	it('gets the details of a tender, also when its ID has special characters', () => {
		const onDetails = vi.fn();

		TestBed.inject(TendersInfra).details('a/b?c').subscribe(onDetails);
		TestBed.inject(HttpTestingController)
			.expectOne(`${CONFIG.apiUrl}/tenders/a%2Fb%3Fc`)
			.flush(tender({ id: 'a/b?c' }));

		expect(onDetails).toHaveBeenCalledExactlyOnceWith(tender({ id: 'a/b?c' }));
	});

	it.each([400, 404])('gives null instead of the details for the status %i', (status) => {
		const onDetails = vi.fn();

		TestBed.inject(TendersInfra).details('1').subscribe(onDetails);
		TestBed.inject(HttpTestingController)
			.expectOne(`${CONFIG.apiUrl}/tenders/1`)
			.flush(null, { status, statusText: 'No tender' });

		expect(onDetails).toHaveBeenCalledExactlyOnceWith(null);
	});

	it.each([403, 429, 500, 503])('gives an error for the status %i', (status) => {
		const onDetails = vi.fn();
		const onError = vi.fn();

		TestBed.inject(TendersInfra).details('1').subscribe({ next: onDetails, error: onError });
		TestBed.inject(HttpTestingController)
			.expectOne(`${CONFIG.apiUrl}/tenders/1`)
			.flush(null, { status, statusText: 'Failed' });

		expect(onDetails).not.toHaveBeenCalled();
		expect(onError).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ status }));
	});

	it('gives an error when there is no connection', () => {
		const onDetails = vi.fn();
		const onError = vi.fn();

		TestBed.inject(TendersInfra).details('1').subscribe({ next: onDetails, error: onError });
		TestBed.inject(HttpTestingController)
			.expectOne(`${CONFIG.apiUrl}/tenders/1`)
			.error(new ProgressEvent('error'));

		expect(onDetails).not.toHaveBeenCalled();
		expect(onError).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ status: 0 }));
	});
});
