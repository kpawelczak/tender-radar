import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TransferState } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { tender } from '@tender-radar/common/interface/testing';
import { APP_CONFIG, AppConfig } from '@tender-radar/web/core';
import { READY_LIST, READY_TENDER } from './ready-page';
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

	describe('in a page rendered ahead', () => {
		it('gives the list in the page at once, and then the current one', () => {
			const ready = { fetchedAt: '2026-12-08T05:00:00Z', tenders: [tender({ id: 'ready' })] };
			const current = { fetchedAt: '2026-12-09T05:00:00Z', tenders: [tender({ id: 'current' })] };
			TestBed.inject(TransferState).set(READY_LIST, ready);
			const onList = vi.fn();

			TestBed.inject(TendersInfra).list().subscribe(onList);
			expect(onList.mock.calls).toEqual([[ready]]);
			TestBed.inject(HttpTestingController).expectOne(`${CONFIG.apiUrl}/tenders`).flush(current);

			expect(onList.mock.calls).toEqual([[ready], [current]]);
		});

		it('gives the tender in the page at once, and then the current one', () => {
			const ready = tender({ id: '1', title: 'Ready' });
			const current = tender({ id: '1', title: 'Current' });
			TestBed.inject(TransferState).set(READY_TENDER, ready);
			const onDetails = vi.fn();

			TestBed.inject(TendersInfra).details('1').subscribe(onDetails);
			expect(onDetails.mock.calls).toEqual([[ready]]);
			TestBed.inject(HttpTestingController).expectOne(`${CONFIG.apiUrl}/tenders/1`).flush(current);

			expect(onDetails.mock.calls).toEqual([[ready], [current]]);
		});

		it('leaves out a tender in the page that has another ID', () => {
			TestBed.inject(TransferState).set(READY_TENDER, tender({ id: 'other' }));
			const onDetails = vi.fn();

			TestBed.inject(TendersInfra).details('1').subscribe(onDetails);
			TestBed.inject(HttpTestingController)
				.expectOne(`${CONFIG.apiUrl}/tenders/1`)
				.flush(tender({ id: '1' }));

			expect(onDetails.mock.calls).toEqual([[tender({ id: '1' })]]);
		});

		it('loads only the current list on the second request, such as a retry', () => {
			const ready = { fetchedAt: null, tenders: [tender({ id: 'ready' })] };
			const current = { fetchedAt: null, tenders: [tender({ id: 'current' })] };
			TestBed.inject(TransferState).set(READY_LIST, ready);
			const infra = TestBed.inject(TendersInfra);
			infra.list().subscribe();
			TestBed.inject(HttpTestingController).expectOne(`${CONFIG.apiUrl}/tenders`).flush(current);
			const onList = vi.fn();

			infra.list().subscribe(onList);
			TestBed.inject(HttpTestingController).expectOne(`${CONFIG.apiUrl}/tenders`).flush(current);

			expect(onList.mock.calls).toEqual([[current]]);
		});

		it('gives an error from the API after the tender in the page', () => {
			const ready = tender({ id: '1' });
			TestBed.inject(TransferState).set(READY_TENDER, ready);
			const onDetails = vi.fn();
			const onError = vi.fn();

			TestBed.inject(TendersInfra).details('1').subscribe({ next: onDetails, error: onError });
			TestBed.inject(HttpTestingController)
				.expectOne(`${CONFIG.apiUrl}/tenders/1`)
				.flush(null, { status: 500, statusText: 'Failed' });

			expect(onDetails.mock.calls).toEqual([[ready]]);
			expect(onError).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ status: 500 }));
		});
	});
});
