import { ChangeDetectionStrategy, Component, input, ViewEncapsulation } from '@angular/core';

@Component({
	selector: 'tr-star-icon',
	changeDetection: ChangeDetectionStrategy.OnPush,
	encapsulation: ViewEncapsulation.None,
	template: `
		<svg
			class="tr-icon"
			[class.tr-fill-current]="isFilled()"
			viewBox="0 0 24 24"
			aria-hidden="true"
		>
			<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8-6.2-3.2L5.8 21 7 14.2l-5-4.9 6.9-1Z" />
		</svg>
	`,
})
export class StarIconComponent {
	readonly isFilled = input(false);
}
