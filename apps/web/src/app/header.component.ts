import { ChangeDetectionStrategy, Component, inject, ViewEncapsulation } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { ThemeIconComponent } from '@tender-radar/web/components';
import {
	APP_NAME,
	IS_SERVER,
	LANGUAGE,
	Language,
	Theme,
	ThemeRepository,
} from '@tender-radar/web/core';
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
						[attr.href]="isServer ? null : otherLanguage.path + address()"
					>
						{{ otherLanguage.label }}
						<span class="tr-sr-only">{{ otherLanguage.name }}</span>
					</a>
					<button
						type="button"
						class="tr-button-icon tr-border-header tr-focus-header"
						data-testid="theme-switch"
						(click)="themeRepository.toggle()"
					>
						<span class="tr-d-flex tr-d-none-dark">
							<tr-theme-icon [theme]="themes.DARK" />
							<span class="tr-sr-only" i18n>Switch to the dark theme</span>
						</span>
						<span class="tr-d-flex tr-d-none-light">
							<tr-theme-icon [theme]="themes.LIGHT" />
							<span class="tr-sr-only" i18n>Switch to the light theme</span>
						</span>
					</button>
				</div>
			</div>
		</header>
	`,
})
export class HeaderComponent {
	private readonly router = inject(Router);

	protected readonly isServer = inject(IS_SERVER);
	protected readonly themeRepository = inject(ThemeRepository);
	protected readonly themes = Theme;
	protected readonly appName = APP_NAME;
	protected readonly otherLanguage = OTHER_LANGUAGES[inject(LANGUAGE)];

	/** The current page and its filters, without the language. */
	protected readonly address = toSignal(
		this.router.events.pipe(
			filter((event) => event instanceof NavigationEnd),
			map(() => this.router.url),
		),
		{ initialValue: this.router.url },
	);
}
