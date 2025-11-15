import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterOutlet, NavigationEnd } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { filter } from 'rxjs/operators';

@Component({
	selector: 'app-vessels-menu',
	standalone: true,
	imports: [CommonModule, RouterLink, RouterOutlet, MatCardModule, MatButtonModule, MatIconModule],
	templateUrl: './vessels-menu.html',
	styleUrls: ['./vessels-menu.scss']
})
export class VesselsMenu {
	t = inject(TRANSLATION_SERVICE_TOKEN);
	private router = inject(Router);
	isRootRoute = signal(this.checkIsRootRoute(this.router.url));

	constructor() {
		this.router.events.pipe(
			filter((event): event is NavigationEnd => event instanceof NavigationEnd)
		).subscribe((event: NavigationEnd) => {
			this.isRootRoute.set(this.checkIsRootRoute(event.urlAfterRedirects));
		});
	}

	private checkIsRootRoute(url: string): boolean {
		const cleanUrl = url.split('?')[0]; // Remove query params
		return cleanUrl === '/vessels' || cleanUrl === '/vessels/';
	}
}

