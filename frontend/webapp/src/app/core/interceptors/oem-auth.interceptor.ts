import { HttpInterceptorFn, HttpRequest, HttpHandlerFn, HttpEvent } from '@angular/common/http';
import { Observable, switchMap, take } from 'rxjs';
import { inject } from '@angular/core';
import { OidcSecurityService } from 'angular-auth-oidc-client';
import { environment } from '../../../environments/environment';

/**
 * Custom HTTP Interceptor for OEM Backend
 * Ensures JWT token is sent with all requests to the OEM backend (different port)
 */
export const oemAuthInterceptor: HttpInterceptorFn = (
    req: HttpRequest<unknown>,
    next: HttpHandlerFn
): Observable<HttpEvent<unknown>> => {
    const oidcService = inject(OidcSecurityService);

    // Check if request is going to OEM backend
    if (req.url.startsWith(environment.oemBackendUrl)) {
        return oidcService.getAccessToken().pipe(
            take(1),
            switchMap(token => {
                if (token) {
                    const clonedReq = req.clone({
                        setHeaders: {
                            Authorization: `Bearer ${token}`
                        }
                    });
                    return next(clonedReq);
                }
                return next(req);
            })
        );
    }

    return next(req);
};
