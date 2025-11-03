import { Injectable, signal } from '@angular/core';
import { OidcSecurityService } from 'angular-auth-oidc-client';

@Injectable({ providedIn: 'root' })
export class AuthService {
  isAuthenticated = signal(false);
  userName = signal<string | null>(null);
  roles = signal<string[]>([]);

  constructor(private oidc: OidcSecurityService) {
    this.oidc.checkAuth().subscribe(({ isAuthenticated, userData }) => {
      this.isAuthenticated.set(isAuthenticated);
      if (isAuthenticated) {
        this.userName.set(userData?.name ?? userData?.preferred_username ?? null);
        this.roles.set(userData?.realm_access?.roles ?? []);
      } else {
        this.userName.set(null);
        this.roles.set([]);
      }
    });
  }

  login() {
    this.oidc.authorize();
  }

  logout() {
    this.oidc.logoffAndRevokeTokens().subscribe();
  }
}
