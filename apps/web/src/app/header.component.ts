import { ChangeDetectionStrategy, Component, inject, ViewEncapsulation } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { ThemeIconComponent } from '@tender-radar/web/components';
import { LANGUAGE, Language, Theme, ThemeRepository } from '@tender-radar/web/core';
import { filter, map } from 'rxjs';

/** Each language's link to the other one. Its name is in the language it leads to. */
const OTHER_LANGUAGES = {
	[Language.POLISH]: {
		code: Language.ENGLISH,
		label: 'EN',
		name: 'English version',
		path: '/en',
	},
	[Language.ENGLISH]: { code: Language.POLISH, label: 'PL', name: 'Wersja polska', path: '' },
};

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
					{{ appName }}
				</a>
				<div class="tr-d-flex tr-gap-2">
					<a
						class="tr-button-icon tr-border-header tr-focus-header tr-text-sm tr-font-bold tr-no-underline"
						data-testid="language-switch"
						[attr.lang]="otherLanguage.code"
						[attr.hreflang]="otherLanguage.code"
						[href]="otherLanguage.path + address()"
					>
						{{ otherLanguage.label }}
						<span class="tr-sr-only">{{ otherLanguage.name }}</span>
					</a>
					<button
						type="button"
						class="tr-button-icon tr-border-header tr-focus-header"
						data-testid="theme-switch"
						[attr.aria-label]="themeLabels[otherTheme]"
						(click)="themes.toggle()"
					>
						<tr-theme-icon [theme]="otherTheme" />
					</button>
				</div>
			</div>
		</header>
	`,
})
export class HeaderComponent {
	private readonly router = inject(Router);

	protected readonly themes = inject(ThemeRepository);
	protected readonly appName = 'Tender Radar';
	protected readonly otherLanguage = OTHER_LANGUAGES[inject(LANGUAGE)];
	protected readonly themeLabels = {
		[Theme.DARK]: $localize`Switch to the dark theme`,
		[Theme.LIGHT]: $localize`Switch to the light theme`,
	};

	/** The current page and its filters, without the language. */
	protected readonly address = toSignal(
		this.router.events.pipe(
			filter((event) => event instanceof NavigationEnd),
			map(() => this.router.url),
		),
		{ initialValue: this.router.url },
	);
}
