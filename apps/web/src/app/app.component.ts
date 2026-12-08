import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { HeaderComponent } from './header.component';

@Component({
	selector: 'tr-root',
	changeDetection: ChangeDetectionStrategy.OnPush,
	encapsulation: ViewEncapsulation.None,
	imports: [HeaderComponent, RouterOutlet],
	template: `
		<tr-header />
		<router-outlet />
	`,
})
export class AppComponent {}
