import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideAuth, authInterceptor } from 'angular-auth-oidc-client';

import { routes } from './app.routes';
import { ApiConfiguration } from './api/api-configuration';
import { authConfig } from './auth.config';
import { REPOSITORY_PROVIDERS, SERVICE_PROVIDERS } from './infrastructure/config/dependency-injection.config';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    provideHttpClient(
      withInterceptors([
        authInterceptor()
      ])
    ),

    provideAuth({ config: authConfig }),

    { provide: ApiConfiguration, useValue: { rootUrl: '' } },

    // Repository providers for onion architecture
    ...REPOSITORY_PROVIDERS,

    // Service providers for onion architecture
    ...SERVICE_PROVIDERS
  ]
};
