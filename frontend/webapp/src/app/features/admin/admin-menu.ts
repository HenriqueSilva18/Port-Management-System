import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterOutlet, NavigationEnd } from '@angular/router';
import { TranslationService } from '../../core/services/translation.service';
import { filter } from 'rxjs/operators';

import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmIconImports } from '@spartan-ng/helm/icon';
import { provideIcons } from '@ng-icons/core';
import {
  lucideSearch, lucideUserPlus, lucideUsers, lucideShield, lucideMail,
  lucideFileText, lucideArrowLeft, lucideChevronRight, lucideClipboardList
} from '@ng-icons/lucide';

@Component({
  selector: 'app-admin-menu',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    RouterOutlet,
    ...HlmButtonImports,
    ...HlmIconImports
  ],
  providers: [
    provideIcons({
      lucideSearch, lucideUserPlus, lucideUsers, lucideShield, lucideMail,
      lucideFileText, lucideArrowLeft, lucideChevronRight, lucideClipboardList
    })
  ],
  templateUrl: './admin-menu.html',
  styleUrls: ['./admin-menu.scss']
})
export class AdminMenu {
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
    return url === '/admin' || url === '/admin/';
  }

  onBack(): void {
    window.history.back();
  }
}
