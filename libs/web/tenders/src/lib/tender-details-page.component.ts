import { ViewportScroller } from '@angular/common';
import {
	ChangeDetectionStrategy,
	Component,
	computed,
	DestroyRef,
	effect,
	inject,
	ViewEncapsulation,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Meta, Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { BackIconComponent, ExternalLinkIconComponent } from '@tender-radar/web/components';
import { APP_NAME, LANGUAGE } from '@tender-radar/web/core';
import { Subject } from 'rxjs';
import { DeadlineTextComponent } from './deadline-text.component';
import { load } from './load-state';
import { Mark } from './mark.vm';
import { MarkButtonsComponent } from './mark-buttons.component';
import { MarksRepository } from './marks.repository';
import { polishClock } from './polish-clock';
import { ScorePanelComponent } from './score-panel.component';
import { toDetails } from './tender-details.vm';
import { TenderListRepository } from './tender-list.repository';
import { TendersInfra } from './tenders.infra';

/** The tags that describe a tender in the head, for search engines and link previews. */
const HEAD_TAGS = ["name='description'", "property='og:title'", "property='og:description'"];

@Component({
	selector: 'tr-tender-details-page',
	changeDetection: ChangeDetectionStrategy.OnPush,
	encapsulation: ViewEncapsulation.None,
	imports: [
		BackIconComponent,
		DeadlineTextComponent,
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
				<ng-container i18n>All tenders</ng-container>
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
								<tr-deadline-text [deadline]="tender.deadline" />
							</p>
							@if (tender.deadline.date; as date) {
								<p class="tr-color-muted" i18n>Deadline: {{ date }}</p>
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
							<ng-container i18n>Read the notice on TED</ng-container>
							<tr-external-link-icon />
						</a>
					</div>
					<div class="tr-d-grid tr-gap-8 tr-content-start tr-max-w-160 tr-break-words">
						@if (tender.score; as score) {
							<section>
								<h2 class="tr-text-lg tr-font-regular tr-color-accent" i18n>Why this score</h2>
								<p class="tr-mt-2" data-testid="reason">{{ score.reason }}</p>
							</section>
						}
						@if (tender.requirements.length) {
							<section>
								<h2 class="tr-text-lg tr-font-regular tr-color-accent" i18n>Key requirements</h2>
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
							<h2 class="tr-text-lg tr-font-regular tr-color-accent" i18n>Notice</h2>
							<dl class="facts tr-d-grid tr-gap-2 tr-mt-2" data-testid="facts">
								@for (fact of tender.facts; track fact.label) {
									<dt class="tr-color-muted">{{ fact.label }}</dt>
									<dd>{{ fact.value }}</dd>
								}
							</dl>
						</section>
						<p class="tr-text-sm tr-color-muted" i18n>
							The score is a suggestion. Check the original notice before you decide. Your marks are
							saved in this browser only.
						</p>
					</div>
				</div>
			} @else if (view.isMissing) {
				<h1 class="tr-mt-4 tr-text-xl tr-font-bold" data-testid="missing" i18n>
					There is no tender at this address
				</h1>
			}
			<p class="tr-color-muted" role="status">
				@if (view.isLoading) {
					<ng-container i18n>Loading the tender…</ng-container>
				}
			</p>
			@if (view.hasFailed) {
				<div class="tr-d-flex tr-flex-wrap tr-items-center tr-gap-4 tr-py-4">
					<p role="alert" data-testid="error" i18n>The tender could not be loaded.</p>
					<button type="button" class="tr-button" data-testid="retry" i18n (click)="retries.next()">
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
	private readonly language = inject(LANGUAGE);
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
			tender: content && toDetails(content, this.now(), this.language),
			mark: this.marks.marks().get(this.id) ?? null,
			isLoading,
			isMissing: !content && !isLoading && !hasFailed,
			hasFailed,
		};
	});

	constructor() {
		inject(TenderListRepository).keepOpenedId(this.id);
		inject(ViewportScroller).scrollToPosition([0, 0]);

		const pageTitle = inject(Title);
		const meta = inject(Meta);
		effect(() => {
			const tender = this.vm().tender;
			if (!tender) return;
			pageTitle.setTitle(`${tender.title} - ${APP_NAME}`);
			meta.updateTag({ name: 'description', content: tender.summary });
			meta.updateTag({ property: 'og:title', content: tender.title });
			meta.updateTag({ property: 'og:description', content: tender.summary });
		});
		inject(DestroyRef).onDestroy(() => {
			for (const selector of HEAD_TAGS) meta.removeTag(selector);
		});
	}

	protected toggleMark(mark: Mark): void {
		this.marks.toggle(this.id, mark);
	}
}
