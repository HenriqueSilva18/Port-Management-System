import { inject } from '@angular/core';
import { CanActivateFn, Router, ActivatedRouteSnapshot, UrlTree } from '@angular/router';
import { AUTH_SERVICE_TOKEN } from '@app/application/ports/auth.service.interface';
import { Observable, of } from 'rxjs';
import { filter, switchMap, take } from 'rxjs/operators';
import { toObservable } from '@angular/core/rxjs-interop';

/**
 * Route guard that checks if the user has the required role to access a route.
 * Uses the IAuthenticationService interface from the application layer,
 * making it independent of the specific authentication implementation.
 */
export const canActivateRole: CanActivateFn = (route: ActivatedRouteSnapshot): Observable<boolean | UrlTree> => {
  const authService = inject(AUTH_SERVICE_TOKEN);
  const router = inject(Router);

  // Convert the 'internalRoleLoaded' signal to an Observable
  const isLoaded$ = toObservable(authService.internalRoleLoaded);

  return isLoaded$.pipe(
    filter(loaded => loaded === true), // Wait until the signal is 'true'
    take(1), // Take the first 'true' value and unsubscribe
    switchMap(() => {
      const allowedRoles = route.data?.['roles'] as string[] | undefined;

      // 1. Protected route but no roles defined? Block.
      if (!allowedRoles || allowedRoles.length === 0) {
        console.error('AuthGuard: Protected route but no roles defined.', route.pathFromRoot);
        return of(router.createUrlTree(['/access-denied']));
      }

      // 2. Check if user has any of the allowed roles using the service method
      const isAuthorized = authService.hasAnyRole(allowedRoles);
      
      if (isAuthorized) {
        const userRole = authService.internalRole();
        console.log(`AuthGuard: Access granted for role: ${userRole}`);
        return of(true);
      } else {
        const userRole = authService.internalRole();
        console.warn(`AuthGuard: Role '${userRole}' not authorized. Allowed: [${allowedRoles.join(', ')}].`);
        return of(router.createUrlTree(['/access-denied']));
      }
    })
  );
};
