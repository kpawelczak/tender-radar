import { ChangeDetectionStrategy, Component, input, ViewEncapsulation } from '@angular/core';
import { GOOD_SCORE, POSSIBLE_SCORE } from '@tender-radar/common/utils';
import { FitBadgeComponent } from './fit-badge.component';
import { FIT_CLASSES } from './fit-classes';
import { ScoreLabel } from './tender-labels.vm';

/** The score on a scale that shows where a possible and a good fit start. */
@Component({
	selector: 'tr-score-panel',
	changeDetection: ChangeDetectionStrategy.OnPush,
	encapsulation: ViewEncapsulation.None,
	imports: [FitBadgeComponent],
	template: `
		<div class="tr-bg-card tr-border tr-border-card tr-rounded-xl tr-p-4">
			@if (score(); as score) {
				@let classes = fitClasses[score.fit];
				<div class="tr-d-flex tr-items-start tr-justify-between">
					<p class="tr-color-muted">
						<span class="tr-sr-only" i18n>Score</span>
						<span class="tr-text-3xl tr-font-bold tr-leading-none" [class]="classes.number">{{
							score.value
						}}</span>
						&ngsp;<ng-container i18n>of 100</ng-container>
					</p>
					<tr-fit-badge [score]="score" />
				</div>
				<div class="tr-relative tr-mt-4 tr-bg-track tr-rounded-md tr-overflow-hidden">
					<div class="tr-h-8" [class]="classes.bar" [style.width.%]="score.value"></div>
					@for (limit of limits; track limit.value) {
						<div class="limit tr-absolute tr-bg-marker" [style.left.%]="limit.value"></div>
					}
				</div>
				<div class="tr-relative tr-mt-2 tr-h-5 tr-text-xs tr-color-muted">
					@for (limit of limits; track limit.value) {
						<span class="limit-label tr-absolute tr-whitespace-nowrap" [style.left.%]="limit.value">
							{{ limit.label }} {{ limit.value }}
						</span>
					}
				</div>
			} @else {
				<p class="tr-color-muted" i18n>Not scored yet</p>
			}
		</div>
	`,
	styles: `
		tr-score-panel {
			.limit {
				inset-block: 0;
				width: 2px;
			}

			.limit-label {
				transform: translateX(-50%);
			}
		}
	`,
})
export class ScorePanelComponent {
	readonly score = input.required<ScoreLabel | null>();

	protected readonly fitClasses = FIT_CLASSES;
	protected readonly limits = [
		{ label: $localize`possible`, value: POSSIBLE_SCORE },
		{ label: $localize`good`, value: GOOD_SCORE },
	];
}
