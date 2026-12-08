import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';

/** For a link that leaves the app. */
@Component({
	selector: 'tr-external-link-icon',
	changeDetection: ChangeDetectionStrategy.OnPush,
	encapsulation: ViewEncapsulation.None,
	template: `
		<svg class="tr-icon" viewBox="0 0 24 24" aria-hidden="true">
			<path d="M15 3h6v6M21 3l-11 11M18 13v8H3V6h8" />
		</svg>
	`,
})
export class ExternalLinkIconComponent {}
