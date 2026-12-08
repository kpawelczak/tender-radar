import { ChangeDetectionStrategy, Component, input, ViewEncapsulation } from '@angular/core';
import { Theme } from '@tender-radar/web/core';

/** A sun for the light theme, and a moon for the dark one. */
@Component({
	selector: 'tr-theme-icon',
	changeDetection: ChangeDetectionStrategy.OnPush,
	encapsulation: ViewEncapsulation.None,
	template: `
		<svg class="tr-icon" viewBox="0 0 24 24" aria-hidden="true">
			@switch (theme()) {
				@case (themes.LIGHT) {
					<circle cx="12" cy="12" r="4" />
					<path
						d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"
					/>
				}
				@case (themes.DARK) {
					<path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8Z" />
				}
			}
		</svg>
	`,
})
export class ThemeIconComponent {
	readonly theme = input.required<Theme>();

	protected readonly themes = Theme;
}
