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

  // Sinal para saber se o fetch do /api/users/me terminou
  internalRoleLoaded = signal(false);

  constructor() {
    this.oidc.checkAuth().subscribe(({ isAuthenticated, userData, accessToken }) => {
      console.log('🔐 CheckAuth result:', { isAuthenticated, userData, hasToken: !!accessToken });

      this.isAuthenticated.set(isAuthenticated);

      if (isAuthenticated && accessToken) {
        this.userName.set(userData?.name ?? userData?.preferred_username ?? null);
        this.keycloakRoles.set(userData?.realm_access?.roles ?? []);

        console.log('✅ User is authenticated, fetching internal role...');
        // O fetch agora é subscrito aqui
        this.fetchInternalRole().subscribe();
      } else {
        console.log('❌ User is NOT authenticated');
        this.userName.set(null);
        this.keycloakRoles.set([]);
        this.internalRole.set(null);
        this.internalRoleLoaded.set(true); // Não há nada a carregar, está "pronto"
      }
    });
  }

  // A função agora retorna um Observable
  private fetchInternalRole(): Observable<InternalUser | null> {
    console.log('📡 Fetching internal role from /api/users/me');

    this.internalRoleLoaded.set(false); // A começar o load

    return this.http.get<InternalUser>('/api/users/me')
      .pipe(
        tap(user => {
          console.log('✅ Internal role fetched:', user);
          // Se user.role for "" (string vazia), guardamos ""
          this.internalRole.set(user.role);
          this.userName.set(user.name);
        }),
        catchError(error => {
          console.error("❌ Falha ao buscar papel interno:", error);

          // Lógica para utilizador DEACTIVATED
          const errorBody = error?.error;
          if (error.status === 401 && errorBody && typeof errorBody === 'string' && errorBody.includes('DEACTIVATED')) {
            console.log('🛑 User account is DEACTIVATED. Setting role.');
            this.internalRole.set('DEACTIVATED');
          } else {
            this.internalRole.set(null); // Outros erros (ex: 404, 500)
          }
          return of(null);
        }),
        finalize(() => {
          this.internalRoleLoaded.set(true); // Terminou o load (com sucesso ou falha)
          console.log(`🏁 Internal role load finished. Role is: ${this.internalRole()}`);
        })
      );
  }

  login() {
    console.log('🔑 Initiating login...');
    this.oidc.authorize();
  }

  /** Faz o logout completo, incluindo no Keycloak */
  logout() {
    this.oidc.logoffAndRevokeTokens().subscribe(() => this.clearLocalState());
  }

  private clearLocalState() {
    this.isAuthenticated.set(false);
    this.userName.set(null);
    this.keycloakRoles.set([]);
    this.internalRole.set(null);
    this.internalRoleLoaded.set(false); // Resetar o estado de load
  }
}
