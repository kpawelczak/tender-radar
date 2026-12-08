import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { HeaderComponent } from './header.component';

@Component({
	selector: 'tr-root',
	imports: [HeaderComponent, RouterOutlet],
	template: `
		<tr-header />
		<router-outlet />
	`,
})
export class AppComponent {}
