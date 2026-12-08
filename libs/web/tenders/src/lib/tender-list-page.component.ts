import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { TenderListItem } from '@tender-radar/common/interface';
import { toPolishTime } from '@tender-radar/common/utils';
import { catchError, interval, map, of, scan, startWith, Subject, switchMap } from 'rxjs';
import { TenderCardComponent } from './tender-card.component';
import { toCard } from './tender-card.vm';
import { TenderFiltersComponent } from './tender-filters.component';
import { DEFAULT_FILTERS, readFilters, TenderFilters, toQueryParams } from './tender-filters.vm';
import { countLabel, selectTenders } from './tender-list.vm';
import { TendersInfra } from './tenders.infra';

interface LoadState {
	/** The last tenders that were loaded. They stay when a later request fails. */
	tenders: TenderListItem[] | null;
	isLoading: boolean;
	hasFailed: boolean;
}

const LOADING: LoadState = { tenders: null, isLoading: true, hasFailed: false };

const CLOCK_INTERVAL_MS = 60_000;

@Component({
	selector: 'tr-tender-list-page',
	imports: [TenderCardComponent, TenderFiltersComponent],
	template: `
		@let view = vm();
		<main class="tr-container tr-py-8">
			<h1 class="tr-text-2xl tr-font-bold">Public tenders worth your time</h1>
			<p class="intro tr-mt-2 tr-color-muted">
				Scored for an example office that designs river, flood protection and sewage works in
				southern Poland, and does not build them.
			</p>
			<tr-tender-filters
				class="tr-d-block tr-mt-6"
				[filters]="view.filters"
				(changed)="changeFilters($event)"
			/>
			<div class="tr-d-flex tr-flex-wrap tr-items-center tr-gap-4 tr-py-4">
				<p class="tr-color-muted" role="status" data-testid="status">{{ view.status }}</p>
				@if (view.canClear) {
					<button type="button" class="tr-button" data-testid="clear" (click)="clearFilters()">
						Clear the filters
					</button>
				}
				@if (view.hasFailed) {
					<p role="alert" data-testid="error">The tenders could not be loaded.</p>
					<button type="button" class="tr-button" data-testid="retry" (click)="retries.next()">
						Try again
					</button>
				}
			</div>
			<ul class="tr-d-grid tr-gap-3">
				@for (card of view.cards; track card.id) {
					<li><tr-tender-card [card]="card" /></li>
				}
			</ul>
			<p class="tr-mt-6 tr-text-sm tr-color-muted">
				Claude suggests the scores. Source: TED, the EU's public procurement journal.
			</p>
		</main>
	`,
	styles: `
		.intro {
			max-width: 40rem;
		}
	`,
})
export class TenderListPageComponent {
	private readonly infra = inject(TendersInfra);
	private readonly route = inject(ActivatedRoute);
	private readonly router = inject(Router);

	protected readonly retries = new Subject<void>();

	private readonly load = toSignal(
		this.retries.pipe(
			startWith(undefined),
			switchMap(() =>
				this.infra.list().pipe(
					map((tenders): Partial<LoadState> => ({ tenders, isLoading: false })),
					startWith({ isLoading: true, hasFailed: false }),
					catchError(() => of({ isLoading: false, hasFailed: true })),
				),
			),
			scan((state, change): LoadState => ({ ...state, ...change }), LOADING),
		),
		{ initialValue: LOADING },
	);

	/** Moves on while the page stays open, so a tender closes on time. */
	private readonly now = toSignal(
		interval(CLOCK_INTERVAL_MS).pipe(map(() => toPolishTime(new Date()))),
		{ initialValue: toPolishTime(new Date()) },
	);

	private readonly queryParams = toSignal(this.route.queryParams, { requireSync: true });
	private readonly filters = computed(() => readFilters(this.queryParams()));

	protected readonly vm = computed(() => {
		const { tenders, isLoading, hasFailed } = this.load();
		const filters = this.filters();
		const now = this.now();
		const cards = selectTenders(tenders ?? [], filters, now).map((tender) => toCard(tender, now));
		const loadedStatus = tenders ? countLabel(cards.length, tenders.length) : '';
		return {
			filters,
			cards,
			hasFailed,
			status: isLoading ? 'Loading the tenders…' : loadedStatus,
			canClear: !!tenders?.length && !cards.length,
		};
	});

	/** Typing and dragging change the filters many times, so they don't add steps to go back to. */
	protected changeFilters(change: Partial<TenderFilters>): void {
		const isGradual = change.search !== undefined || change.minScore !== undefined;
		this.showFilters({ ...this.filters(), ...change }, isGradual);
	}

	protected clearFilters(): void {
		this.showFilters({ ...DEFAULT_FILTERS, sort: this.filters().sort }, false);
	}

	private showFilters(filters: TenderFilters, replaceUrl: boolean): void {
		this.router.navigate([], {
			relativeTo: this.route,
			queryParams: toQueryParams(filters),
			replaceUrl,
		});
	}
}
