import { ViewportScroller } from '@angular/common';
import {
	ChangeDetectionStrategy,
	Component,
	computed,
	effect,
	inject,
	ViewEncapsulation,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { BackIconComponent, ExternalLinkIconComponent } from '@tender-radar/web/components';
import { Subject } from 'rxjs';
import { load } from './load-state';
import { Mark } from './mark.vm';
import { MarkButtonsComponent } from './mark-buttons.component';
import { MarksRepository } from './marks.repository';
import { polishClock } from './polish-clock';
import { ScorePanelComponent } from './score-panel.component';
import { toDetails } from './tender-details.vm';
import { TenderListRepository } from './tender-list.repository';
import { TendersInfra } from './tenders.infra';

@Component({
	selector: 'tr-tender-details-page',
	changeDetection: ChangeDetectionStrategy.OnPush,
	encapsulation: ViewEncapsulation.None,
	imports: [
		BackIconComponent,
		ExternalLinkIconComponent,
		MarkButtonsComponent,
		RouterLink,
		ScorePanelComponent,
	],
	template: `
		@let view = vm();
		<main class="tr-container tr-py-4">
			<a
				class="tr-d-inline-flex tr-items-center tr-gap-2 tr-h-11 tr-color-accent tr-no-underline"
				routerLink="/"
				queryParamsHandling="preserve"
				data-testid="back"
			>
				<tr-back-icon />
				All tenders
			</a>
			@if (view.tender; as tender) {
				<div class="tr-mt-4 tr-break-words" lang="pl">
					<h1 class="tr-max-w-160 tr-text-xl tr-font-bold" data-testid="title">
						{{ tender.title }}
					</h1>
					<p class="tr-mt-2 tr-color-muted" data-testid="origin">{{ tender.origin }}</p>
				</div>
				<div
					class="layout tr-d-grid tr-gap-8 tr-gap-x-16 tr-mt-6 tr-border-t tr-border-rule tr-py-6"
				>
					<div>
						<tr-score-panel [score]="tender.score" />
						<div class="tr-mt-6" data-testid="deadline">
							<p class="tr-text-lg tr-font-bold" [class.tr-color-urgent]="tender.deadline.isUrgent">
								{{ tender.deadline.label }}
							</p>
							@if (tender.deadline.date; as date) {
								<p class="tr-color-muted">Deadline: {{ date }}</p>
							}
						</div>
						<tr-mark-buttons
							class="tr-d-block tr-mt-6"
							[mark]="view.mark"
							(toggled)="toggleMark($event)"
						/>
						<a
							class="tr-d-inline-flex tr-items-center tr-gap-2 tr-h-11 tr-mt-6 tr-color-accent tr-font-bold"
							data-testid="notice"
							[href]="tender.link"
						>
							Read the notice on TED
							<tr-external-link-icon />
						</a>
					</div>
					<div class="tr-d-grid tr-gap-8 tr-content-start tr-max-w-160 tr-break-words">
						@if (tender.score; as score) {
							<section>
								<h2 class="tr-text-lg tr-font-regular tr-color-accent">Why this score</h2>
								<p class="tr-mt-2" data-testid="reason">{{ score.reason }}</p>
							</section>
						}
						@if (tender.requirements.length) {
							<section>
								<h2 class="tr-text-lg tr-font-regular tr-color-accent">Key requirements</h2>
								<ul
									class="tr-d-grid tr-gap-2 tr-mt-2 tr-pl-5 tr-list-disc"
									data-testid="requirements"
								>
									@for (requirement of tender.requirements; track $index) {
										<li>{{ requirement }}</li>
									}
								</ul>
							</section>
						}
						<section>
							<h2 class="tr-text-lg tr-font-regular tr-color-accent">Notice</h2>
							<dl class="facts tr-d-grid tr-gap-2 tr-mt-2" data-testid="facts">
								@for (fact of tender.facts; track fact.label) {
									<dt class="tr-color-muted">{{ fact.label }}</dt>
									<dd>{{ fact.value }}</dd>
								}
							</dl>
						</section>
						<p class="tr-text-sm tr-color-muted">
							The score is a suggestion. Check the original notice before you decide. Your marks are
							saved in this browser only.
						</p>
					</div>
				</div>
			} @else if (view.isMissing) {
				<h1 class="tr-mt-4 tr-text-xl tr-font-bold" data-testid="missing">
					There is no tender at this address
				</h1>
			}
			<p class="tr-color-muted" role="status">{{ view.status }}</p>
			@if (view.hasFailed) {
				<div class="tr-d-flex tr-flex-wrap tr-items-center tr-gap-4 tr-py-4">
					<p role="alert" data-testid="error">The tender could not be loaded.</p>
					<button type="button" class="tr-button" data-testid="retry" (click)="retries.next()">
						Try again
					</button>
				</div>
			}
		</main>
	`,
	styles: `
		tr-tender-details-page {
			.layout {
				grid-template-columns: 18.75rem 1fr;
			}

			.facts {
				grid-template-columns: minmax(6rem, 9.5rem) 1fr;
			}

			@media (max-width: 1024px) {
				.layout {
					grid-template-columns: 1fr;
				}
			}
		}
	`,
})
export class TenderDetailsPageComponent {
	private readonly infra = inject(TendersInfra);
	private readonly marks = inject(MarksRepository);
	/** No link leads from one tender to another, so the ID never changes while the page is open. */
	private readonly id: string = inject(ActivatedRoute).snapshot.params['id'];

	protected readonly retries = new Subject<void>();

	private readonly load = toSignal(
		load(() => this.infra.details(this.id), this.retries),
		{ requireSync: true },
	);
	private readonly now = polishClock();

	protected readonly vm = computed(() => {
		const { content, isLoading, hasFailed } = this.load();
		return {
			tender: content && toDetails(content, this.now()),
			mark: this.marks.marks().get(this.id) ?? null,
			status: isLoading ? 'Loading the tender…' : '',
			isMissing: !content && !isLoading && !hasFailed,
			hasFailed,
		};
	});

	constructor() {
		inject(TenderListRepository).keepOpenedId(this.id);
		inject(ViewportScroller).scrollToPosition([0, 0]);

		const pageTitle = inject(Title);
		effect(() => {
			const tender = this.vm().tender;
			if (tender) pageTitle.setTitle(`${tender.title} - Tender Radar`);
		});
	}

	protected toggleMark(mark: Mark): void {
		this.marks.toggle(this.id, mark);
	}
}
