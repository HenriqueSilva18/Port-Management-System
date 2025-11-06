import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterOutlet, NavigationEnd } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { TranslationService } from '../../core/translation.service';
import { filter } from 'rxjs/operators';

@Component({
  selector: 'app-vessel-types-menu',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    RouterOutlet,
    MatCardModule,
    MatButtonModule,
    MatIconModule
  ],
  templateUrl: './vessel-types-menu.html',
  styleUrls: ['./vessel-types-menu.scss']
})
export class VesselTypesMenu {
  t = inject(TranslationService);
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
    return url === '/vessel-types' || url === '/vessel-types/';
  }
}
