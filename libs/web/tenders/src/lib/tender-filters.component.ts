import {
	ChangeDetectionStrategy,
	Component,
	inject,
	input,
	output,
	ViewEncapsulation,
} from '@angular/core';
import { IS_SERVER } from '@tender-radar/web/core';
import { MARK_OPTIONS, SCORE_STEP, SORT_OPTIONS, TenderFilters } from './tender-filters.vm';

@Component({
	selector: 'tr-tender-filters',
	changeDetection: ChangeDetectionStrategy.OnPush,
	encapsulation: ViewEncapsulation.None,
	template: `
		<div
			class="filters tr-d-grid tr-gap-4 tr-border-y tr-border-rule tr-py-4"
			role="search"
			aria-label="Filter the tenders"
			i18n-aria-label
			[attr.inert]="isServer ? '' : null"
		>
			<label class="wide tr-d-grid tr-gap-2">
				<span class="tr-text-sm" i18n>Search</span>
				<input
					#search
					type="search"
					class="tr-field"
					placeholder="Title, buyer or place"
					i18n-placeholder
					data-testid="search"
					[value]="filters().search"
					(input)="changed.emit({ search: search.value })"
				/>
			</label>
			<label class="tr-d-grid tr-gap-2">
				<span class="tr-text-sm" i18n>Minimum score: {{ filters().minScore }}</span>
				<input
					#minScore
					type="range"
					class="tr-m-0 tr-h-11 tr-w-full"
					min="0"
					max="100"
					data-testid="min-score"
					[step]="scoreStep"
					[value]="filters().minScore"
					(input)="changed.emit({ minScore: minScore.valueAsNumber })"
				/>
			</label>
			<label class="tr-d-grid tr-gap-2">
				<span class="tr-text-sm" i18n>Marked</span>
				<select
					#mark
					class="tr-field"
					data-testid="mark"
					(change)="changed.emit({ mark: markOptions[mark.selectedIndex].value })"
				>
					@for (option of markOptions; track option.value) {
						<option [value]="option.value ?? ''" [selected]="option.value === filters().mark">
							{{ option.label }}
						</option>
					}
				</select>
			</label>
			<label class="tr-d-grid tr-gap-2">
				<span class="tr-text-sm" i18n>Sort by</span>
				<select
					#sort
					class="tr-field"
					data-testid="sort"
					(change)="changed.emit({ sort: sortOptions[sort.selectedIndex].value })"
				>
					@for (option of sortOptions; track option.value) {
						<option [value]="option.value" [selected]="option.value === filters().sort">
							{{ option.label }}
						</option>
					}
				</select>
			</label>
			<label class="tr-self-end tr-h-11 tr-d-flex tr-items-center tr-gap-2">
				<input
					#openOnly
					type="checkbox"
					class="tr-m-0 tr-h-5 tr-w-5"
					data-testid="open-only"
					[checked]="filters().openOnly"
					(change)="changed.emit({ openOnly: openOnly.checked })"
				/>
				<span i18n>Open only</span>
			</label>
		</div>
	`,
	styles: `
		tr-tender-filters {
			.filters {
				grid-template-columns: 2fr 1.3fr 1fr 1fr auto;
			}

			@media (max-width: 1024px) {
				.filters {
					grid-template-columns: 1fr auto;
				}

				.wide {
					grid-column: 1 / -1;
				}
			}
		}
	`,
})
export class TenderFiltersComponent {
	readonly filters = input.required<TenderFilters>();
	readonly changed = output<Partial<TenderFilters>>();

	protected readonly isServer = inject(IS_SERVER);
	protected readonly scoreStep = SCORE_STEP;
	protected readonly markOptions = MARK_OPTIONS;
	protected readonly sortOptions = SORT_OPTIONS;
}
