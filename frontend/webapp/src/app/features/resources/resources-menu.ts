import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterOutlet, NavigationEnd } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { filter } from 'rxjs/operators';

@Component({
	selector: 'app-resources-menu',
	standalone: true,
	imports: [CommonModule, RouterLink, RouterOutlet, MatCardModule, MatButtonModule, MatIconModule],
	templateUrl: './resources-menu.html',
	styleUrls: ['./resources-menu.scss']
})
export class ResourcesMenu {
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
		return url === '/resources' || url === '/resources/';
	}
}



