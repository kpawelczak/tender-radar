import { Component, input } from '@angular/core';
import { Fit, TenderCard } from './tender-card.vm';

@Component({
	selector: 'tr-tender-card',
	template: `
		@let tender = card();
		<article class="layout tr-d-grid tr-bg-card tr-border tr-border-card tr-rounded-xl tr-p-4">
			<div data-testid="score">
				@if (tender.score; as score) {
					@let classes = fitClasses[score.fit];
					<div class="tr-d-flex tr-items-center tr-justify-between">
						<span class="tr-text-2xl tr-font-bold tr-leading-none" [class]="classes.number">
							<span class="tr-sr-only">Score</span>
							{{ score.value }}
						</span>
						<span
							class="badge tr-rounded tr-px-2 tr-py-1 tr-text-xs tr-font-bold tr-uppercase"
							[class]="classes.badge"
						>
							{{ score.label }}
						</span>
					</div>
					<div class="bar tr-mt-2 tr-bg-track tr-rounded-md tr-overflow-hidden">
						<div class="filled" [class]="classes.bar" [style.width.%]="score.value"></div>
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
					<p class="reason tr-mt-2" data-testid="reason">{{ score.reason }}</p>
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
	styles: `
		/* The browser skips a card that is off screen, and remembers its height once drawn. */
		:host {
			display: block;
			content-visibility: auto;
			contain-intrinsic-size: auto 8.5rem;
		}

		.layout {
			grid-template-columns: 12rem 1fr 8.5rem;
			gap: 0.75rem 1.5rem;
		}

		.badge {
			letter-spacing: 0.05em;
		}

		.bar,
		.filled {
			height: 1.125rem;
		}

		.reason {
			max-width: 41rem;
		}

		a {
			text-decoration-color: var(--tr-field-border);
			text-underline-offset: 0.2em;
		}

		a:hover {
			text-decoration-color: currentColor;
		}

		/* The heading cuts off long titles, and would cut off the link's outline too. */
		a:focus-visible {
			outline: none;
		}

		h2:has(a:focus-visible) {
			outline: 2px solid var(--tr-accent);
			outline-offset: 2px;
		}

		@media (max-width: 1024px) {
			:host {
				contain-intrinsic-size: auto 17rem;
			}

			.layout {
				grid-template-columns: 1fr;
			}
		}
	`,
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
