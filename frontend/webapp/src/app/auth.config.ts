import { OpenIdConfiguration } from 'angular-auth-oidc-client';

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
  
  // Secure token storage configuration
  storage: typeof Storage !== 'undefined' ? sessionStorage : null, // Use sessionStorage for better security (cleared on tab close)
  
  secureRoutes: ['/api'],
  
  // Handle token refresh errors
  ignoreNonceAfterRefresh: true,
  autoUserInfo: false,
  
  // Security settings
  historyCleanupOff: false,
  maxIdTokenIatOffsetAllowedInSeconds: 600,
};
