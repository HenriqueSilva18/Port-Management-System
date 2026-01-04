// src/config/keycloak.config.ts

export const keycloakConfig = {
    authority: process.env.KEYCLOAK_AUTHORITY,
    clientId: process.env.KEYCLOAK_CLIENT_ID,

    // URLs derivadas
    get issuer() {
        return this.authority;
    },
    get jwksUri() {
        return `${this.authority}/protocol/openid-connect/certs`;
    },
    get authorizationUrl() {
        return `${this.authority}/protocol/openid-connect/auth`;
    },
    get tokenUrl() {
        return `${this.authority}/protocol/openid-connect/token`;
    },
};

// Roles da aplicação (mesmos que tens no Angular)
export const APP_ROLES = {
    ADMIN: 'ADMIN',
    PORT_AUTHORITY_OFFICER: 'PORT_AUTHORITY_OFFICER',
    LOGISTICS_OPERATOR: 'LOGISTICS_OPERATOR',
    SHIPPING_AGENT_REPRESENTATIVE: 'SHIPPING_AGENT_REPRESENTATIVE',
    PORT_OPERATIONS_SUPERVISOR: 'PORT_OPERATIONS_SUPERVISOR',
    TESTER: 'TESTER',
} as const;

export type AppRole = typeof APP_ROLES[keyof typeof APP_ROLES];