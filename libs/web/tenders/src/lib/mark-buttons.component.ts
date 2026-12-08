import {
	ChangeDetectionStrategy,
	Component,
	input,
	output,
	ViewEncapsulation,
} from '@angular/core';
import { CrossIconComponent, StarIconComponent } from '@tender-radar/web/components';
import { Mark, MARK_LABELS } from './mark.vm';

@Component({
	selector: 'tr-mark-buttons',
	changeDetection: ChangeDetectionStrategy.OnPush,
	encapsulation: ViewEncapsulation.None,
	imports: [CrossIconComponent, StarIconComponent],
	template: `
		@let isInteresting = mark() === marks.INTERESTING;
		@let isNotInteresting = mark() === marks.NOT_INTERESTING;
		@let buttonClass = isCompact() ? 'tr-button-icon' : 'tr-button';
		<div class="tr-d-flex tr-gap-2">
			<button
				type="button"
				data-testid="interesting"
				[class]="buttonClass"
				[class.tr-color-muted]="!isInteresting"
				[class.tr-color-interesting]="isInteresting"
				[class.tr-bg-interesting]="isInteresting"
				[attr.aria-pressed]="isInteresting"
				[attr.title]="isCompact() ? labels[marks.INTERESTING] : null"
				(click)="toggled.emit(marks.INTERESTING)"
			>
				@if (isCompact()) {
					<tr-star-icon [isFilled]="isInteresting" />
				}
				<span [class.tr-sr-only]="isCompact()">{{ labels[marks.INTERESTING] }}</span>
			</button>
			<button
				type="button"
				data-testid="not-interesting"
				[class]="buttonClass"
				[class.tr-color-muted]="!isNotInteresting"
				[class.tr-color-not-interesting]="isNotInteresting"
				[class.tr-bg-not-interesting]="isNotInteresting"
				[attr.aria-pressed]="isNotInteresting"
				[attr.title]="isCompact() ? labels[marks.NOT_INTERESTING] : null"
				(click)="toggled.emit(marks.NOT_INTERESTING)"
			>
				@if (isCompact()) {
					<tr-cross-icon />
				}
				<span [class.tr-sr-only]="isCompact()">{{ labels[marks.NOT_INTERESTING] }}</span>
			</button>
		</div>
	`,
})
export class MarkButtonsComponent {
	readonly mark = input.required<Mark | null>();
	/** Shows icons instead of words. */
	readonly isCompact = input(false);
	readonly toggled = output<Mark>();

	protected readonly marks = Mark;
	protected readonly labels = MARK_LABELS;
}
