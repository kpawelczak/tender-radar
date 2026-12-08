import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Theme, ThemeRepository } from '@tender-radar/web/core';

@Component({
	selector: 'tr-header',
	imports: [RouterLink],
	template: `
		<header class="tr-bg-header tr-color-header">
			<div class="tr-container tr-d-flex tr-items-center tr-justify-between tr-py-4">
				<a
					class="tr-d-flex tr-items-center tr-gap-3 tr-color-header tr-text-lg tr-font-bold tr-no-underline"
					routerLink="/"
				>
					<span class="logo tr-rounded" aria-hidden="true"></span>
					Tender Radar
				</a>
				<button
					type="button"
					class="tr-button-icon tr-border-header"
					data-testid="theme-switch"
					[attr.aria-label]="isDark() ? 'Switch to the light theme' : 'Switch to the dark theme'"
					(click)="themes.toggle()"
				>
					<svg
						width="20"
						height="20"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						stroke-linecap="round"
						stroke-linejoin="round"
						aria-hidden="true"
					>
						@if (isDark()) {
							<circle cx="12" cy="12" r="4" />
							<path
								d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"
							/>
						} @else {
							<path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8Z" />
						}
					</svg>
				</button>
			</div>
		</header>
	`,
	styles: `
		.logo {
			width: 1.875rem;
			height: 0.8125rem;
			background: linear-gradient(to right, var(--tr-logo-on) 62%, var(--tr-logo-off) 62%);
		}

		/* The light theme's accent is too dark for the header, which is dark in both themes. */
		:focus-visible {
			outline-color: var(--tr-logo-on);
		}
	`,
})
export class HeaderComponent {
	protected readonly themes = inject(ThemeRepository);
	protected readonly isDark = computed(() => this.themes.theme() === Theme.DARK);
}
