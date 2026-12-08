import { ChangeDetectionStrategy, Component, inject, ViewEncapsulation } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ThemeIconComponent } from '@tender-radar/web/components';
import { ThemeRepository } from '@tender-radar/web/core';

@Component({
	selector: 'tr-header',
	changeDetection: ChangeDetectionStrategy.OnPush,
	encapsulation: ViewEncapsulation.None,
	imports: [RouterLink, ThemeIconComponent],
	template: `
		@let otherTheme = themes.otherTheme();
		<header class="tr-bg-header tr-color-header">
			<div class="tr-container tr-d-flex tr-items-center tr-justify-between tr-py-4">
				<a
					class="tr-d-flex tr-items-center tr-gap-3 tr-color-header tr-text-lg tr-font-bold tr-no-underline tr-focus-header"
					routerLink="/"
				>
					<span class="tr-icon-logo" aria-hidden="true"></span>
					Tender Radar
				</a>
				<button
					type="button"
					class="tr-button-icon tr-border-header tr-focus-header"
					data-testid="theme-switch"
					[attr.aria-label]="'Switch to the ' + otherTheme + ' theme'"
					(click)="themes.toggle()"
				>
					<tr-theme-icon [theme]="otherTheme" />
				</button>
			</div>
		</header>
	`,
})
export class HeaderComponent {
	protected readonly themes = inject(ThemeRepository);
}
