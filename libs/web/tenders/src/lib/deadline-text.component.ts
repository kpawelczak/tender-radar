import { ChangeDetectionStrategy, Component, input, ViewEncapsulation } from '@angular/core';
import { DeadlineLabel, DeadlineStatus } from './tender-labels.vm';

@Component({
	selector: 'tr-deadline-text',
	changeDetection: ChangeDetectionStrategy.OnPush,
	encapsulation: ViewEncapsulation.None,
	template: `
		@switch (deadline().status) {
			@case (statuses.NOT_GIVEN) {
				<ng-container i18n>No deadline given</ng-container>
			}
			@case (statuses.CLOSED) {
				<ng-container i18n>Closed</ng-container>
			}
			@case (statuses.CLOSES_TODAY) {
				<ng-container i18n>Closes today</ng-container>
			}
			@case (statuses.OPEN) {
				<ng-container i18n>{deadline().daysLeft, plural,
					=1 {1 day left}
					other {{{ deadline().daysLeft }} days left}
				}</ng-container>
			}
		}
	`,
})
export class DeadlineTextComponent {
	readonly deadline = input.required<DeadlineLabel>();

	protected readonly statuses = DeadlineStatus;
}
