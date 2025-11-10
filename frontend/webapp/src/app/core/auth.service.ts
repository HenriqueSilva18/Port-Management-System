import { Injectable, signal, inject } from '@angular/core';
import { OidcSecurityService } from 'angular-auth-oidc-client';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { tap, catchError, finalize } from 'rxjs/operators';

interface InternalUser {
  id: string;
  email: string;
  name: string;
  role: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private oidc = inject(OidcSecurityService);
  private http = inject(HttpClient);

  isAuthenticated = signal(false);
  userName = signal<string | null>(null);
  keycloakRoles = signal<string[]>([]);
  internalRole = signal<string | null>(null);

  // Signal to know if the /api/users/me fetch has finished
  internalRoleLoaded = signal(false);

  constructor() {
    // Subscribe to authentication state changes
    this.oidc.checkAuth().subscribe(({ isAuthenticated, userData, accessToken }) => {
      console.log('🔐 CheckAuth result:', { isAuthenticated, userData, hasToken: !!accessToken });

      this.isAuthenticated.set(isAuthenticated);

      if (isAuthenticated && accessToken) {
        this.userName.set(userData?.name ?? userData?.preferred_username ?? null);
        this.keycloakRoles.set(userData?.realm_access?.roles ?? []);

        console.log('✅ User is authenticated, fetching internal role...');
        // The fetch is now subscribed here
        this.fetchInternalRole().subscribe();
      } else {
        console.log('❌ User is NOT authenticated');
        this.userName.set(null);
        this.keycloakRoles.set([]);
        this.internalRole.set(null);
        this.internalRoleLoaded.set(true); // Nothing to load, it's "ready"
      }
    });

    // Handle token refresh errors - force re-login if refresh fails
    this.oidc.isAuthenticated$.subscribe(({ isAuthenticated }) => {
      if (!isAuthenticated && this.isAuthenticated()) {
        // Token refresh failed or session expired
        console.warn('⚠️ Token refresh failed or session expired. Clearing local state.');
        this.clearLocalState();
      }
    });
  }

  // The function now returns an Observable
  private fetchInternalRole(): Observable<InternalUser | null> {
    console.log('📡 Fetching internal role from /api/users/me');

    this.internalRoleLoaded.set(false); // Starting the load

    return this.http.get<InternalUser>('/api/users/me')
      .pipe(
        tap(user => {
          console.log('✅ Internal role fetched:', user);
          // If user.role is "" (empty string), we save ""
          this.internalRole.set(user.role);
          this.userName.set(user.name);
        }),
        catchError(error => {
          console.error("❌ Failed to fetch internal role:", error);

          // Logic for DEACTIVATED user
          const errorBody = error?.error;
          if (error.status === 401 && errorBody && typeof errorBody === 'string' && errorBody.includes('DEACTIVATED')) {
            console.log('🛑 User account is DEACTIVATED. Setting role.');
            this.internalRole.set('DEACTIVATED');
          } else {
            this.internalRole.set(null); // Other errors (e.g., 404, 500)
          }
          return of(null);
        }),
        finalize(() => {
          this.internalRoleLoaded.set(true); // Load finished (success or failure)
          console.log(`🏁 Internal role load finished. Role is: ${this.internalRole()}`);
        })
      );
  }

  login() {
    console.log('🔑 Initiating login...');
    this.oidc.authorize();
  }

  /** Performs complete logout, including Keycloak */
  logout() {
    this.oidc.logoffAndRevokeTokens().subscribe(() => this.clearLocalState());
  }

  private clearLocalState() {
    this.isAuthenticated.set(false);
    this.userName.set(null);
    this.keycloakRoles.set([]);
    this.internalRole.set(null);
    this.internalRoleLoaded.set(false); // Reset load state
  }
}
