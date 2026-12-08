import {
	afterNextRender,
	ChangeDetectionStrategy,
	Component,
	computed,
	inject,
	viewChildren,
	ViewEncapsulation,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, tap } from 'rxjs';
import { load } from './load-state';
import { MarksRepository } from './marks.repository';
import { polishClock } from './polish-clock';
import { TenderCardComponent } from './tender-card.component';
import { toCard } from './tender-card.vm';
import { TenderFiltersComponent } from './tender-filters.component';
import { DEFAULT_FILTERS, readFilters, TenderFilters, toQueryParams } from './tender-filters.vm';
import { TenderListRepository } from './tender-list.repository';
import { selectTenders, statusLabel, updatedLabel } from './tender-list.vm';
import { TendersInfra } from './tenders.infra';

@Component({
	selector: 'tr-tender-list-page',
	changeDetection: ChangeDetectionStrategy.OnPush,
	encapsulation: ViewEncapsulation.None,
	imports: [TenderCardComponent, TenderFiltersComponent],
	template: `
		@let view = vm();
		<main class="tr-container tr-py-8">
			<h1 class="tr-text-2xl tr-font-bold">Public tenders worth your time</h1>
			<p class="tr-mt-2 tr-max-w-160 tr-color-muted">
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
				@if (view.updated; as updated) {
					<p class="tr-ml-auto tr-color-muted" data-testid="updated">{{ updated }}</p>
				}
			</div>
			<ul class="tr-d-grid tr-gap-3">
				@for (card of view.cards; track card.id) {
					<li>
						<tr-tender-card [card]="card" (markToggled)="marks.toggle(card.id, $event)" />
					</li>
				}
			</ul>
			<p class="tr-mt-6 tr-text-sm tr-color-muted">
				Claude suggests the scores. Your marks are saved in this browser only. Source: TED, the EU's
				public procurement journal.
			</p>
		</main>
	`,
})
export class TenderListPageComponent {
	private readonly infra = inject(TendersInfra);
	private readonly route = inject(ActivatedRoute);
	private readonly router = inject(Router);
	private readonly lastVisit = inject(TenderListRepository);
	private readonly cards = viewChildren(TenderCardComponent);

	protected readonly marks = inject(MarksRepository);
	protected readonly retries = new Subject<void>();

	private readonly load = toSignal(
		load(
			() => this.infra.list().pipe(tap((list) => this.lastVisit.keepList(list))),
			this.retries,
			this.lastVisit.list(),
		),
		{ requireSync: true },
	);
	private readonly now = polishClock();

	private readonly queryParams = toSignal(this.route.queryParams, { requireSync: true });
	private readonly filters = computed(() => readFilters(this.queryParams()));

	protected readonly vm = computed(() => {
		const load = this.load();
		const tenders = load.content?.tenders ?? [];
		const filters = this.filters();
		const now = this.now();
		const marks = this.marks.marks();
		const cards = selectTenders(tenders, marks, filters, now).map((tender) =>
			toCard(tender, marks.get(tender.id) ?? null, now),
		);
		return {
			filters,
			cards,
			hasFailed: load.hasFailed,
			status: statusLabel(load, cards.length),
			updated: updatedLabel(load.content),
			canClear: !!tenders.length && !cards.length,
		};
	});

	constructor() {
		const openedId = this.lastVisit.openedId();
		afterNextRender(() =>
			this.cards()
				.find(({ card }) => card().id === openedId)
				?.focus(),
		);
	}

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
