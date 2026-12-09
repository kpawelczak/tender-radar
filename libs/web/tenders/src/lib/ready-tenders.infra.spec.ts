import { TransferState } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { PageData } from '@tender-radar/common/interface';
import { tender } from '@tender-radar/common/interface/testing';
import { PAGE_DATA, READY_LIST, READY_TENDER } from './ready-page';
import { ReadyTendersInfra } from './ready-tenders.infra';

function readyInfra(page: PageData | null): ReadyTendersInfra {
	TestBed.configureTestingModule({
		providers: [ReadyTendersInfra, ...(page ? [{ provide: PAGE_DATA, useValue: page }] : [])],
	});
	return TestBed.inject(ReadyTendersInfra);
}

describe('ReadyTendersInfra', () => {
	it('gives the list of the page, and puts it in the page for the browser', () => {
		const list = { fetchedAt: null, tenders: [tender()] };
		const onList = vi.fn();

		readyInfra({ list }).list().subscribe(onList);

		expect(onList).toHaveBeenCalledExactlyOnceWith(list);
		expect(TestBed.inject(TransferState).get(READY_LIST, null)).toEqual(list);
	});

	it('gives the tender of the page, and puts it in the page for the browser', () => {
		const onDetails = vi.fn();

		readyInfra({ tender: tender({ id: '1' }) })
			.details('1')
			.subscribe(onDetails);

		expect(onDetails).toHaveBeenCalledExactlyOnceWith(tender({ id: '1' }));
		expect(TestBed.inject(TransferState).get(READY_TENDER, null)).toEqual(tender({ id: '1' }));
	});

	it.each([
		{ name: 'without data', page: null },
		{ name: 'when the page has only a tender', page: { tender: tender() } },
	])('never gives a list $name', ({ page }) => {
		const onList = vi.fn();

		readyInfra(page).list().subscribe({ next: onList, complete: onList, error: onList });

		expect(onList).not.toHaveBeenCalled();
		expect(TestBed.inject(TransferState).hasKey(READY_LIST)).toBe(false);
	});

	it.each([
		{ name: 'without data', page: null },
		{ name: "for another tender's ID", page: { tender: tender({ id: 'other' }) } },
	])('never gives a tender $name', ({ page }) => {
		const onDetails = vi.fn();

		readyInfra(page)
			.details('1')
			.subscribe({ next: onDetails, complete: onDetails, error: onDetails });

		expect(onDetails).not.toHaveBeenCalled();
		expect(TestBed.inject(TransferState).hasKey(READY_TENDER)).toBe(false);
	});
});
