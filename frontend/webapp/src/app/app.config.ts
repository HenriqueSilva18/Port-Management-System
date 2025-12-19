import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideAuth, authInterceptor } from 'angular-auth-oidc-client';

import { routes } from './app.routes';
import { ApiConfiguration } from './api/api-configuration';
import { authConfig } from './auth.config';
import { REPOSITORY_PROVIDERS, SERVICE_PROVIDERS } from './infrastructure/config/dependency-injection.config';
import { environment } from '../environments/environment';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    provideAnimationsAsync(),
    provideHttpClient(
      // TEMP: Disabled for local dev - Keycloak server not accessible
      // withInterceptors([
      //   authInterceptor()
      // ])
    ),

    // TEMP: Disabled for local dev - Keycloak server not accessible
    // provideAuth({ config: authConfig }),

    { provide: ApiConfiguration, useValue: { rootUrl: environment.apiBaseUrl } },

    // Repository providers for onion architecture
    ...REPOSITORY_PROVIDERS,

    // Service providers for onion architecture
    ...SERVICE_PROVIDERS
  ]
};


