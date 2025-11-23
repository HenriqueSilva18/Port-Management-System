import { Component, inject, OnInit, OnDestroy, signal } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { AUTH_SERVICE_TOKEN } from '@app/application/ports/auth.service.interface';

@Component({
  selector: 'app-access-denied',
  standalone: true,
  imports: [CommonModule, MatCardModule, MatButtonModule, MatIconModule],
  template: `
    <div class="denied-container">
      <mat-card class="denied-card">
        <mat-card-header>
          <mat-icon mat-card-avatar color="warn">error</mat-icon>
          <mat-card-title>{{ t.translate('access_denied_title') }}</mat-card-title>
          <mat-card-subtitle>{{ t.translate('access_denied_subtitle') }}</mat-card-subtitle>
        </mat-card-header>
        <mat-card-content>
          <p>{{ getErrorMessage() }}</p>

          @if (isInvalidUser) {
            <p class="redirect-message">
              {{ t.translate('access_denied_redirecting') }} {{ countdown() }}s...
            </p>
          }

        </mat-card-content>
        <mat-card-actions>

          @if (isInvalidUser) {
            <button mat-flat-button color="primary" (click)="doLogin()">
              {{ t.translate('login_now') }}
            </button>
          } @else {
            <button mat-stroked-button (click)="goHome()">
              {{ t.translate('back_to_home') }}
            </button>
          }

        </mat-card-actions>
      </mat-card>
    </div>
  `,
  styles: [`
    .denied-container { display: flex; justify-content: center; align-items: center; padding-top: 48px; }
    .denied-card { max-width: 500px; }
    .mat-icon[mat-card-avatar] { font-size: 36px; width: 36px; height: 36px; }
    .redirect-message { font-weight: 500; color: var(--mat-primary-color, #00695c); }
  `]
})
export class AccessDeniedComponent implements OnInit, OnDestroy {
  t = inject(TRANSLATION_SERVICE_TOKEN);
  auth = inject(AUTH_SERVICE_TOKEN);
  private router = inject(Router);

  countdown = signal(5);
  isInvalidUser = false;
  private intervalId: any;

  ngOnInit(): void {
    const role = this.auth.internalRole();

    // Lista de papéis que consideramos "inválidos" e devem ser forçados a sair
    const invalidRoles = ['DEACTIVATED', 'GUEST', null, ''];

    if (invalidRoles.includes(role)) {
      this.isInvalidUser = true;
      this.startCountdown();
    } else {
      // É um utilizador válido (ADMIN, LOGISTICS_OPERATOR, etc.)
      this.isInvalidUser = false;
    }
  }

  ngOnDestroy(): void {
    this.clearTimer();
  }

  getErrorMessage(): string {
    const role = this.auth.internalRole();

    if (role === 'DEACTIVATED') {
      return this.t.translate('access_denied_inactive');
    }
    // Se o papel carregou e é null, "" ou GUEST
    if (this.auth.internalRoleLoaded() && (role === null || role === '' || role === 'GUEST')) {
      return this.t.translate('access_denied_no_role');
    }
    // Se o papel é válido mas não tem permissão
    if (role) {
      return this.t.translate('access_denied_unauthorized');
    }
    // Se ainda está a carregar
    return this.t.translate('loading') + '...';
  }

  private startCountdown(): void {
    this.clearTimer();
    this.intervalId = setInterval(() => {
      this.countdown.update(c => c - 1);
      if (this.countdown() <= 0) {
        this.doLogin();
      }
    }, 1000);
  }

  /** Esta ação é apenas para utilizadores inválidos */
  doLogin(): void {
    this.clearTimer();
    // Faz logout completo (limpa sessão do Keycloak)
    this.auth.logout();
  }

  /** Esta ação é apenas para utilizadores válidos mas não autorizados */
  goHome(): void {
    this.router.navigate(['/']);
  }

  private clearTimer(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }
}
