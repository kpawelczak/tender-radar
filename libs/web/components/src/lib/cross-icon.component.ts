import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';

@Component({
	selector: 'tr-cross-icon',
	changeDetection: ChangeDetectionStrategy.OnPush,
	encapsulation: ViewEncapsulation.None,
	template: `
		<svg class="tr-icon" viewBox="0 0 24 24" aria-hidden="true">
			<path d="M18 6 6 18M6 6l12 12" />
		</svg>
	`,
})
export class CrossIconComponent {}
