import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideAuth, authInterceptor } from 'angular-auth-oidc-client';
import { provideAnimations } from '@angular/platform-browser/animations';
import { routes } from './app.routes';
import { ApiConfiguration } from './api/api-configuration';
import { authConfig } from './auth.config';

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes),
    provideHttpClient(
      withInterceptors([
        authInterceptor()
      ])
    ),
    provideAnimations(),

    provideAuth({ config: authConfig }),

    { provide: ApiConfiguration, useValue: { rootUrl: '' } },
  ]
};
