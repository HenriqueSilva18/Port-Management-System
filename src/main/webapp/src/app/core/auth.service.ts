import { Injectable, signal, inject } from '@angular/core';
import { OidcSecurityService } from 'angular-auth-oidc-client';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { of } from 'rxjs';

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

  constructor() {
    this.oidc.checkAuth().subscribe(({ isAuthenticated, userData, accessToken }) => {
      console.log('🔐 CheckAuth result:', { isAuthenticated, userData, hasToken: !!accessToken });

      this.isAuthenticated.set(isAuthenticated);

      if (isAuthenticated && accessToken) {
        // Guarda os dados do Keycloak
        this.userName.set(userData?.name ?? userData?.preferred_username ?? null);
        this.keycloakRoles.set(userData?.realm_access?.roles ?? []);

        // AGORA SIM, vai buscar o papel interno (porque está autenticado)
        console.log('✅ User is authenticated, fetching internal role...');
        this.fetchInternalRole();
      } else {
        // Limpa tudo se não estiver logado
        console.log('❌ User is NOT authenticated');
        this.userName.set(null);
        this.keycloakRoles.set([]);
        this.internalRole.set(null);
      }
    });
  }

  private fetchInternalRole() {
    console.log('📡 Fetching internal role from /api/users/me');

    this.http.get<InternalUser>('/api/users/me')
      .pipe(
        tap(user => {
          console.log('✅ Internal role fetched:', user);
          this.internalRole.set(user.role);
          this.userName.set(user.name);
        }),
        catchError(error => {
          console.error("❌ Falha ao buscar papel interno:", error);
          this.internalRole.set(null);
          return of(null);
        })
      )
      .subscribe();
  }

  login() {
    console.log('🔑 Initiating login...');
    this.oidc.authorize();
  }

  logout() {
    this.oidc.logoffAndRevokeTokens().subscribe(() => {
      this.isAuthenticated.set(false);
      this.userName.set(null);
      this.keycloakRoles.set([]);
      this.internalRole.set(null);
    });
  }
}
