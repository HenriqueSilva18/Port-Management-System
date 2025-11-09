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

  /**
   * Adicionado de volta para obter o nome do utilizador.
   */
  get userName() {
    return this.auth.userName();
  }

  /**
   * Verifica se o utilizador está autenticado no Keycloak.
   */
  get isLoggedIn() {
    return this.auth.isAuthenticated();
  }

  /**
   * Lógica para decidir se a saudação deve ser mostrada.
   */
  get showGreeting(): boolean {
    // 1. Esperar que a autenticação e o fetch do papel terminem
    if (!this.auth.isAuthenticated() || !this.auth.internalRoleLoaded()) {
      return false;
    }

    const role = this.auth.internalRole(); // Ex: "ADMIN", "GUEST", "DEACTIVATED", "", null

    // 2. Lista de papéis que NÃO devem ver a saudação
    const rolesToHideGreeting = ['DEACTIVATED', 'GUEST', null, ''];

    if (rolesToHideGreeting.includes(role)) {
      return false;
    }

    // 3. Se não for nenhum desses, é um utilizador válido (ADMIN, etc.)
    return true;
  }

  /**
   * Lógica para mostrar o papel formatado.
   */
  get formattedRole(): string {
    // Espera que a chamada API /api/users/me termine
    if (!this.auth.internalRoleLoaded()) {
      return this.t.t('loading').toUpperCase() + '...';
    }

    const role = this.auth.internalRole();

    if (role === 'DEACTIVATED') {
      return this.t.t('account_deactivated').toUpperCase();
    }

    if (role === 'GUEST') {
      return this.t.t('GUEST').toUpperCase();
    }

    if (role) { // "ADMIN", "PORT_AUTHORITY_OFFICER", etc.
      return this.t.t(role).toUpperCase();
    }

    // Se for "" (string vazia) ou null
    return this.t.t('no_role_assigned').toUpperCase();
  }
}
