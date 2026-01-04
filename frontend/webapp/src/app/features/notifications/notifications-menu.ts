import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterOutlet, NavigationEnd } from '@angular/router';
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { AuthService } from '../../core/auth.service';
import { filter } from 'rxjs/operators';

import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmIconImports } from '@spartan-ng/helm/icon';
import { provideIcons } from '@ng-icons/core';
import {
  lucidePlus, lucideList, lucideClipboardCheck, lucideArrowLeft, lucideChevronRight
} from '@ng-icons/lucide';

@Component({
  selector: 'app-notifications-menu',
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
      lucidePlus, lucideList, lucideClipboardCheck, lucideArrowLeft, lucideChevronRight
    })
  ],
  templateUrl: './notifications-menu.html',
  styleUrls: ['./notifications-menu.scss']
})
export class NotificationsMenu {
  t = inject(TRANSLATION_SERVICE_TOKEN);
  auth = inject(AuthService);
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
    return url === '/notifications' || url === '/notifications/';
  }

  onBack(): void {
    window.history.back();
  }
}
