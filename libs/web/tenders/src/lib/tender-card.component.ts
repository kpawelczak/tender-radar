import { ChangeDetectionStrategy, Component, input, ViewEncapsulation } from '@angular/core';
import { Fit } from '@tender-radar/common/interface';
import { TenderCard } from './tender-card.vm';

@Component({
	selector: 'tr-tender-card',
	changeDetection: ChangeDetectionStrategy.OnPush,
	encapsulation: ViewEncapsulation.None,
	template: `
		@let tender = card();
		<article
			class="layout tr-d-grid tr-gap-3 tr-gap-x-6 tr-bg-card tr-border tr-border-card tr-rounded-xl tr-p-4"
		>
			<div data-testid="score">
				@if (tender.score; as score) {
					@let classes = fitClasses[score.fit];
					<div class="tr-d-flex tr-items-center tr-justify-between">
						<span class="tr-text-2xl tr-font-bold tr-leading-none" [class]="classes.number">
							<span class="tr-sr-only">Score</span>
							{{ score.value }}
						</span>
						<span
							class="tr-tracking-wide tr-rounded tr-px-2 tr-py-1 tr-text-xs tr-font-bold tr-uppercase"
							[class]="classes.badge"
						>
							{{ score.label }}
						</span>
					</div>
					<div class="tr-mt-2 tr-bg-track tr-rounded-md tr-overflow-hidden">
						<div class="tr-h-4" [class]="classes.bar" [style.width.%]="score.value"></div>
					</div>
				} @else {
					<span class="tr-color-muted">Not scored yet</span>
				}
			</div>
			<div class="tr-break-words">
				<h2 class="tr-font-bold tr-line-clamp-3 tr-line-clamp-5-tab">
					<a class="tr-color-strong" lang="pl" data-testid="title" [href]="tender.link">{{
						tender.title
					}}</a>
				</h2>
				<p class="tr-mt-1 tr-text-sm tr-color-muted" lang="pl" data-testid="origin">
					{{ tender.origin }}
				</p>
				@if (tender.score; as score) {
					<p class="tr-mt-2 tr-max-w-160" data-testid="reason">{{ score.reason }}</p>
				}
			</div>
			<div class="tr-whitespace-nowrap" data-testid="deadline">
				<p class="tr-font-bold" [class.tr-color-urgent]="tender.deadline.isUrgent">
					{{ tender.deadline.label }}
				</p>
				@if (tender.deadline.date; as date) {
					<p class="tr-text-sm tr-color-muted">{{ date }}</p>
				}
			</div>
		</article>
	`,
	styleUrl: './tender-card.component.scss',
})
export class TenderCardComponent {
	readonly card = input.required<TenderCard>();

	protected readonly fitClasses = {
		[Fit.GOOD]: {
			number: 'tr-color-good',
			bar: 'tr-bg-good',
			badge: 'tr-bg-good-badge tr-color-good-badge',
		},
		[Fit.POSSIBLE]: {
			number: 'tr-color-possible',
			bar: 'tr-bg-possible',
			badge: 'tr-bg-possible-badge tr-color-possible-badge',
		},
		[Fit.POOR]: {
			number: 'tr-color-poor',
			bar: 'tr-bg-poor',
			badge: 'tr-bg-poor-badge tr-color-poor-badge',
		},
	};
}
