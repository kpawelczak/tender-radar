import { Component, input, output } from '@angular/core';
import { SCORE_STEP, TenderFilters, TenderSort } from './tender-filters.vm';

@Component({
	selector: 'tr-tender-filters',
	template: `
		<div
			class="filters tr-d-grid tr-gap-4 tr-border-y tr-border-rule tr-py-4"
			role="search"
			aria-label="Filter the tenders"
		>
			<label class="wide tr-d-grid tr-gap-2">
				<span class="tr-text-sm">Search</span>
				<input
					#search
					type="search"
					class="tr-field"
					placeholder="Title, buyer or place"
					data-testid="search"
					[value]="filters().search"
					(input)="changed.emit({ search: search.value })"
				/>
			</label>
			<label class="wide tr-d-grid tr-gap-2">
				<span class="tr-text-sm">Minimum score: {{ filters().minScore }}</span>
				<input
					#minScore
					type="range"
					min="0"
					max="100"
					data-testid="min-score"
					[step]="scoreStep"
					[value]="filters().minScore"
					(input)="changed.emit({ minScore: minScore.valueAsNumber })"
				/>
			</label>
			<label class="tr-d-grid tr-gap-2">
				<span class="tr-text-sm">Sort by</span>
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
			<label class="open-only tr-d-flex tr-items-center tr-gap-2">
				<input
					#openOnly
					type="checkbox"
					data-testid="open-only"
					[checked]="filters().openOnly"
					(change)="changed.emit({ openOnly: openOnly.checked })"
				/>
				Open only
			</label>
		</div>
	`,
	styles: `
		.filters {
			grid-template-columns: 2fr 1.3fr 1fr auto;
		}

		/* In line with the fields next to it, which have a label above them. */
		.open-only {
			align-self: end;
			height: 2.75rem;
		}

		input[type='range'] {
			width: 100%;
			height: 2.75rem;
			margin: 0;
			accent-color: var(--tr-accent);
		}

		input[type='checkbox'] {
			width: 1.25rem;
			height: 1.25rem;
			margin: 0;
			accent-color: var(--tr-accent);
		}

		@media (max-width: 1024px) {
			.filters {
				grid-template-columns: 1fr auto;
			}

			.wide {
				grid-column: 1 / -1;
			}
		}
	`,
})
export class TenderFiltersComponent {
	readonly filters = input.required<TenderFilters>();
	readonly changed = output<Partial<TenderFilters>>();

	protected readonly scoreStep = SCORE_STEP;
	protected readonly sortOptions = [
		{ value: TenderSort.SCORE, label: 'Best score' },
		{ value: TenderSort.DEADLINE, label: 'Nearest deadline' },
		{ value: TenderSort.PUBLISHED, label: 'Newest' },
	];
}
