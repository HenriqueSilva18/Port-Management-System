import { OpenIdConfiguration } from 'angular-auth-oidc-client';
import { environment } from '../environments/environment';

export const authConfig /* : OpenIdConfiguration */ = {
  authority: import.meta.env.NG_APP_KEYCLOAK_AUTHORITY,
  redirectUrl: window.location.origin,
  postLogoutRedirectUri: window.location.origin,
  clientId: import.meta.env.NG_APP_KEYCLOAK_CLIENT_ID,
  responseType: 'code',
  scope: 'openid profile email',
  silentRenew: true,
  useRefreshToken: true,
  renewTimeBeforeTokenExpiresInSeconds: 60,

  // Include both main backend and OEM backend for JWT token injection
  secureRoutes: ['/api', environment.apiBaseUrl, environment.oemBackendUrl],
};

