import {
	ChangeDetectionStrategy,
	Component,
	ElementRef,
	input,
	output,
	viewChild,
	ViewEncapsulation,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { DeadlineTextComponent } from './deadline-text.component';
import { FitBadgeComponent } from './fit-badge.component';
import { FIT_CLASSES } from './fit-classes';
import { Mark } from './mark.vm';
import { MarkButtonsComponent } from './mark-buttons.component';
import { TenderCard } from './tender-card.vm';

@Component({
	selector: 'tr-tender-card',
	changeDetection: ChangeDetectionStrategy.OnPush,
	encapsulation: ViewEncapsulation.None,
	imports: [DeadlineTextComponent, FitBadgeComponent, MarkButtonsComponent, RouterLink],
	template: `
		@let tender = card();
		<article
			class="layout tr-d-grid tr-gap-3 tr-gap-x-6 tr-bg-card tr-border tr-border-card tr-rounded-xl tr-p-4"
		>
			<div data-testid="score">
				@if (tender.score; as score) {
					@let classes = fitClasses[score.fit];
					<div class="tr-d-flex tr-items-center tr-justify-between">
						<span class="tr-text-2xl tr-font-bold tr-leading-none" [class]="classes.number">
							<span class="tr-sr-only" i18n>Score</span>
							{{ score.value }}
						</span>
						<tr-fit-badge [score]="score" />
					</div>
					<div class="tr-mt-2 tr-bg-track tr-rounded-md tr-overflow-hidden">
						<div class="tr-h-4" [class]="classes.bar" [style.width.%]="score.value"></div>
					</div>
				} @else {
					<span class="tr-color-muted" i18n>Not scored yet</span>
				}
			</div>
			<div class="tr-break-words">
				<h2 class="tr-font-bold tr-line-clamp-3 tr-line-clamp-5-tab">
					<a
						#link
						lang="pl"
						data-testid="title"
						[class]="tender.isDimmed ? 'tr-color-muted' : 'tr-color-strong'"
						[routerLink]="['/tenders', tender.id]"
						queryParamsHandling="preserve"
						>{{ tender.title }}</a
					>
				</h2>
				<p class="tr-mt-1 tr-text-sm tr-color-muted" lang="pl" data-testid="origin">
					{{ tender.origin }}
				</p>
				@if (tender.score; as score) {
					<p class="tr-mt-2 tr-max-w-160" data-testid="reason">{{ score.reason }}</p>
				}
			</div>
			<div class="tr-d-flex tr-justify-between tr-gap-2">
				<div class="tr-whitespace-nowrap" data-testid="deadline">
					<p class="tr-font-bold" [class.tr-color-urgent]="tender.deadline.isUrgent">
						<tr-deadline-text [deadline]="tender.deadline" />
					</p>
					@if (tender.deadline.date; as date) {
						<p class="tr-text-sm tr-color-muted">{{ date }}</p>
					}
				</div>
				<tr-mark-buttons
					[mark]="tender.mark"
					[isCompact]="true"
					(toggled)="markToggled.emit($event)"
				/>
			</div>
		</article>
	`,
	styleUrl: './tender-card.component.scss',
})
export class TenderCardComponent {
	readonly card = input.required<TenderCard>();
	readonly markToggled = output<Mark>();

	private readonly link = viewChild.required<ElementRef<HTMLElement>>('link');

	protected readonly fitClasses = FIT_CLASSES;

	/** Moves to the title, and scrolls to it. */
	focus(): void {
		this.link().nativeElement.focus();
	}
}
