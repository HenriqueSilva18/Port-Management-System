import { inject } from '@angular/core';
import { CanActivateFn, Router, ActivatedRouteSnapshot, UrlTree } from '@angular/router';
import { AuthService } from './auth.service';
import { Observable, of } from 'rxjs';
import { filter, switchMap, take } from 'rxjs/operators';
import { toObservable } from '@angular/core/rxjs-interop';

export const canActivateRole: CanActivateFn = (route: ActivatedRouteSnapshot): Observable<boolean | UrlTree> => {
  const authService = inject(AuthService);
  const router = inject(Router);

  // Converte o signal 'internalRoleLoaded' num Observable
  const isLoaded$ = toObservable(authService.internalRoleLoaded);

  return isLoaded$.pipe(
    filter(loaded => loaded === true), // Espera até o signal ser 'true'
    take(1), // Pega no primeiro valor 'true' e cancela a subscrição
    switchMap(() => {
      const userRole = authService.internalRole();
      const allowedRoles = route.data?.['roles'] as string[] | undefined;

      // 1. Rota protegida mas sem roles definidos? Bloquear.
      if (!allowedRoles || allowedRoles.length === 0) {
        console.error('AuthGuard: Rota protegida mas sem roles definidos.', route.pathFromRoot);
        return of(router.createUrlTree(['/access-denied']));
      }

      // 2. Role é 'null' ou 'undefined'? (API falhou)
      if (userRole === null || userRole === undefined) {
        console.warn('AuthGuard: Acesso negado. Utilizador não tem role (null/undefined).');
        return of(router.createUrlTree(['/access-denied']));
      }

      // 3. Role é 'DEACTIVATED'?
      if (userRole === 'DEACTIVATED') {
        console.warn('AuthGuard: Acesso negado. Utilizador DEACTIVATED.');
        return of(router.createUrlTree(['/access-denied']));
      }

      // 4. Role é uma string vazia "" ?
      if (userRole === "") {
        console.warn('AuthGuard: Acesso negado. Utilizador não tem role (string vazia).');
        return of(router.createUrlTree(['/access-denied']));
      }

      // 5. Role está na lista de permissões?
      // Se chegámos aqui, userRole é uma string válida (ex: "ADMIN")
      const isAuthorized = allowedRoles.includes(userRole);
      if (isAuthorized) {
        console.log(`AuthGuard: Acesso permitido para role: ${userRole}`);
        return of(true); // Permitir
      } else {
        // Tem role, mas não o correto para esta rota
        console.warn(`AuthGuard: Role '${userRole}' não autorizado. Permitido: [${allowedRoles.join(', ')}].`);
        return of(router.createUrlTree(['/access-denied'])); // Negar
      }
    })
  );
};
