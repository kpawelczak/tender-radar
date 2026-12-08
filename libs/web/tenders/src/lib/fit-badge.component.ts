import { ChangeDetectionStrategy, Component, input, ViewEncapsulation } from '@angular/core';
import { Fit } from '@tender-radar/common/interface';
import { ScoreLabel } from './tender-labels.vm';

@Component({
	selector: 'tr-fit-badge',
	changeDetection: ChangeDetectionStrategy.OnPush,
	encapsulation: ViewEncapsulation.None,
	template: `
		<span
			class="tr-d-block tr-tracking-wide tr-rounded tr-px-2 tr-py-1 tr-text-xs tr-font-bold tr-uppercase"
			[class]="classes[score().fit]"
		>
			{{ score().label }}
		</span>
	`,
})
export class FitBadgeComponent {
	readonly score = input.required<ScoreLabel>();

	protected readonly classes = {
		[Fit.GOOD]: 'tr-bg-good-badge tr-color-good-badge',
		[Fit.POSSIBLE]: 'tr-bg-possible-badge tr-color-possible-badge',
		[Fit.POOR]: 'tr-bg-poor-badge tr-color-poor-badge',
	};
}
