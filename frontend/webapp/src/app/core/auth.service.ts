import { Injectable, inject } from '@angular/core';
import { AUTH_SERVICE_TOKEN } from '@app/application/ports/auth.service.interface';

/**
 * Legacy auth service for backward compatibility
 * Delegates to the new authentication service adapter
 */
@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private authService = inject(AUTH_SERVICE_TOKEN);

  isAuthenticated() {
    return this.authService.isAuthenticated();
  }

  userName() {
    return this.authService.userName();
  }

  userEmail() {
    return this.authService.userEmail();
  }

  userId() {
    return this.authService.userId();
  }

  internalRole() {
    return this.authService.internalRole();
  }

  internalRoleLoaded() {
    return this.authService.internalRoleLoaded();
  }

  hasRole(role: string) {
    return this.authService.hasRole(role);
  }

  login() {
    return this.authService.login();
  }

  logout() {
    return this.authService.logout();
  }
}
