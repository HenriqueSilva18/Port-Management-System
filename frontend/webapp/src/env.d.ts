declare interface Env {
  readonly NODE_ENV: string;
  readonly NG_APP_KEYCLOAK_AUTHORITY: string;
  readonly NG_APP_KEYCLOAK_CLIENT_ID: string;
  readonly NG_APP_KEYCLOAK_SCOPE: string;
}

declare interface ImportMeta {
  readonly env: Env;
}
