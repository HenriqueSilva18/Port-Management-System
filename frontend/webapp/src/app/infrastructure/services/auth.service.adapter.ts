import { Injectable, signal, inject, Signal, Optional } from '@angular/core';
import { OidcSecurityService } from 'angular-auth-oidc-client';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { tap, catchError, finalize, map } from 'rxjs/operators';
import { IAuthenticationService } from '@app/application/ports/auth.service.interface';
import { toObservable } from '@angular/core/rxjs-interop';
import { ApiConfiguration } from '../../api/api-configuration';

interface InternalUser {
  id: string;
  email: string;
  name: string;
  role: string;
}

// TEMP: Mock authentication for local development when Keycloak is not accessible
const MOCK_AUTH_ENABLED = true;

/**
 * Infrastructure adapter that implements the IAuthenticationService interface
 * using angular-auth-oidc-client for OIDC authentication.
 *
 * This adapter wraps the existing OIDC authentication logic and provides
 * a clean interface for the application layer to use.
 */
@Injectable({ providedIn: 'root' })
export class AuthenticationServiceAdapter implements IAuthenticationService {
  private oidc = inject(OidcSecurityService, { optional: true });
  private http = inject(HttpClient);
  private config = inject(ApiConfiguration);

  // Signals for reactive state management
  private _isAuthenticated = signal(false);
  private _userName = signal<string | null>(null);
  private _keycloakRoles = signal<string[]>([]);
  private _internalRole = signal<string | null>(null);
  private _internalRoleLoaded = signal(false);

  // Public readonly signals
  readonly isAuthenticated: Signal<boolean> = this._isAuthenticated.asReadonly();
  readonly userName: Signal<string | null> = this._userName.asReadonly();
  readonly keycloakRoles: Signal<string[]> = this._keycloakRoles.asReadonly();
  readonly internalRole: Signal<string | null> = this._internalRole.asReadonly();
  readonly internalRoleLoaded: Signal<boolean> = this._internalRoleLoaded.asReadonly();

  constructor() {
    this.initializeAuth();
  }

  /**
   * Initialize authentication by checking current auth state
   */
  private initializeAuth(): void {
    // TEMP: Mock authentication for local development
    if (MOCK_AUTH_ENABLED) {
      console.log('[AUTH] MOCK MODE: Bypassing Keycloak authentication');
      this._isAuthenticated.set(true);
      this._userName.set('Local Dev User');
      this._keycloakRoles.set(['ADMIN']);
      this._internalRole.set('ADMIN');
      this._internalRoleLoaded.set(true);
      console.log('[AUTH] MOCK MODE: User authenticated as ADMIN');
      return;
    }

    // If oidc service is not available (e.g., provideAuth not configured), treat as not authenticated
    if (!this.oidc) {
      console.log('[AUTH] OIDC service not available');
      this.clearLocalState();
      this._internalRoleLoaded.set(true);
      return;
    }

    this.oidc.checkAuth().subscribe(({ isAuthenticated, userData, accessToken }) => {
      console.log('[AUTH] CheckAuth result:', { isAuthenticated, userData, hasToken: !!accessToken });

      this._isAuthenticated.set(isAuthenticated);

      if (isAuthenticated && accessToken) {
        this._userName.set(userData?.name ?? userData?.preferred_username ?? null);
        this._keycloakRoles.set(userData?.realm_access?.roles ?? []);

        console.log('[AUTH] User is authenticated, fetching internal role...');
        this.fetchInternalRole().subscribe();
      } else {
        console.log('[AUTH] User is NOT authenticated');
        this.clearLocalState();
        this._internalRoleLoaded.set(true);
      }
    });
  }

  /**
   * Fetch the user's internal role from the backend API
   */
  private fetchInternalRole(): Observable<InternalUser | null> {
    console.log('[AUTH] Fetching internal role from /api/users/me');

    this._internalRoleLoaded.set(false);

    return this.http.get<InternalUser>(`${this.config.rootUrl}/api/users/me`).pipe(
      tap(user => {
        console.log('[AUTH] Internal role fetched:', user);
        console.log('[AUTH] User role value:', user.role);
        console.log('[AUTH] User role type:', typeof user.role);
        console.log('[AUTH] User role is null?', user.role === null);
        console.log('[AUTH] User role is undefined?', user.role === undefined);
        console.log('[AUTH] User role is empty string?', user.role === '');

        this._internalRole.set(user.role);
        this._userName.set(user.name);
      }),
      catchError(error => {
        console.error('[AUTH] Failed to fetch internal role:', error);
        console.error('[AUTH] Error status:', error.status);
        console.error('[AUTH] Error body:', error.error);

        const errorBody = error?.error;
        if (
          error.status === 401 &&
          errorBody &&
          typeof errorBody === 'string' &&
          errorBody.includes('DEACTIVATED')
        ) {
          console.log('[AUTH] User account is DEACTIVATED. Setting role.');
          this._internalRole.set('DEACTIVATED');
        } else {
          console.log('[AUTH] Setting role to null due to error');
          this._internalRole.set(null);
        }
        return of(null);
      }),
      finalize(() => {
        this._internalRoleLoaded.set(true);
        console.log(`[AUTH] Internal role load finished. Role is: "${this._internalRole()}"`);
        console.log(`[AUTH] Role loaded signal: ${this._internalRoleLoaded()}`);
      })
    );
  }

  /**
   * Initiates the login process via OIDC
   */
  login(): void {
    // TEMP: Mock mode - already logged in
    if (MOCK_AUTH_ENABLED) {
      console.log('[AUTH] MOCK MODE: Already authenticated, login not needed');
      return;
    }
    if (!this.oidc) {
      console.log('[AUTH] OIDC service not available, cannot login');
      return;
    }
    console.log('[AUTH] Initiating login...');
    this.oidc.authorize();
  }

  /**
   * Logs out the user and revokes tokens
   */
  logout(): void {
    // TEMP: Mock mode - just clear state
    if (MOCK_AUTH_ENABLED) {
      console.log('[AUTH] MOCK MODE: Logout called, clearing mock state');
      this.clearLocalState();
      return;
    }
    if (!this.oidc) {
      console.log('[AUTH] OIDC service not available, just clearing local state');
      this.clearLocalState();
      return;
    }
    this.oidc.logoffAndRevokeTokens().subscribe(() => this.clearLocalState());
  }

  /**
   * Returns an observable of the authentication state
   */
  isAuthenticated$(): Observable<boolean> {
    return toObservable(this._isAuthenticated);
  }

  /**
   * Checks if the user has a specific role
   */
  hasRole(role: string): boolean {
    const currentRole = this._internalRole();

    // Handle special cases
    if (currentRole === null || currentRole === undefined || currentRole === '') {
      return false;
    }

    if (currentRole === 'DEACTIVATED') {
      return false;
    }

    return currentRole === role;
  }

  /**
   * Checks if the user has any of the specified roles
   */
  hasAnyRole(roles: string[]): boolean {
    const currentRole = this._internalRole();

    // Handle special cases
    if (currentRole === null || currentRole === undefined || currentRole === '') {
      return false;
    }

    if (currentRole === 'DEACTIVATED') {
      return false;
    }

    return roles.includes(currentRole);
  }

  /**
   * Clears local authentication state
   */
  private clearLocalState(): void {
    this._isAuthenticated.set(false);
    this._userName.set(null);
    this._keycloakRoles.set([]);
    this._internalRole.set(null);
    this._internalRoleLoaded.set(false);
  }
}
