import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { tender } from '@tender-radar/common/interface/testing';
import { of } from 'rxjs';
import { TenderListPageComponent } from './tender-list-page.component';
import { TendersInfra } from './tenders.infra';

function texts(root: HTMLElement, testId: string): (string | undefined)[] {
	const elements = root.querySelectorAll(`[data-testid="${testId}"]`);
	return [...elements].map((element) => element.textContent?.trim());
}

describe('TenderListPageComponent', () => {
	beforeEach(() => localStorage.clear());

	afterEach(() => vi.useRealTimers());

	it('removes a tender that closes while the page stays open', async () => {
		// Angular updates the page with the real setTimeout.
		vi.useFakeTimers({
			now: new Date('2026-12-08T08:59:30Z'),
			toFake: ['Date', 'setInterval', 'clearInterval'],
		});
		const tenders = [
			tender({ id: '1', title: 'Until 10', deadline: { date: '2026-12-08', time: '10:00:00' } }),
			tender({ id: '2', title: 'Until 11', deadline: { date: '2026-12-08', time: '11:00:00' } }),
		];
		const infra: Pick<TendersInfra, 'list'> = { list: () => of({ fetchedAt: null, tenders }) };
		TestBed.configureTestingModule({
			providers: [provideRouter([]), { provide: TendersInfra, useValue: infra }],
		});
		const fixture = TestBed.createComponent(TenderListPageComponent);
		await fixture.whenStable();
		expect(texts(fixture.nativeElement, 'title')).toEqual(['Until 10', 'Until 11']);
		expect(texts(fixture.nativeElement, 'status')).toEqual(['2 tenders']);

		vi.advanceTimersByTime(60_000);
		await fixture.whenStable();

		expect(texts(fixture.nativeElement, 'title')).toEqual(['Until 11']);
		expect(texts(fixture.nativeElement, 'status')).toEqual(['1 tender']);
	});
});
