import { Component, inject, computed } from '@angular/core';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatButtonModule } from '@angular/material/button';
import { CommonModule } from '@angular/common';
import { TranslationService } from '../../core/translation.service';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, MatToolbarModule, MatSlideToggleModule, MatButtonModule],
  templateUrl: './header.html',
  styleUrl: './header.scss'
})
export class Header {

  auth = inject(AuthService);

  t = inject(TranslationService);

  get isEnglish(): boolean {
    return this.t.lang() === 'en';
  }

  toggleLanguage(event: any) {
    const newLang = event.checked ? 'en' : 'pt';
    this.t.setLang(newLang);
  }

  get userName() {
    return this.auth.userName();
  }

  get isLoggedIn() {
    return this.auth.isAuthenticated();
  }
  get formattedRole(): string {
    const role = this.auth.internalRole();
    if (role) {
      return this.t.t(role).toUpperCase();
    }
    return this.t.t('loading').toUpperCase() + '...';
  }
}
