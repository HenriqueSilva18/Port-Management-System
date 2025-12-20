// src/loaders/swagger.loader.ts

import { Express } from 'express';
import swaggerUi from 'swagger-ui-express';
import { swaggerSpec } from '../api/swagger/swagger.config';
import { keycloakConfig } from '../config/keycloak.config';
import logger from '../shared/logger/logger';

export default function swaggerLoader(app: Express): void {
    const swaggerUiOptions: swaggerUi.SwaggerUiOptions = {
        explorer: true,
        swaggerOptions: {
            // Configuração OAuth2 para o Swagger UI
            oauth2RedirectUrl: `${getBaseUrl()}/swagger/oauth2-redirect.html`,
            oauth: {
                clientId: keycloakConfig.clientId,
                // Deixar vazio para public clients (SPA)
                clientSecret: '',
                appName: 'OEM API - Swagger',
                scopeSeparator: ' ',
                scopes: 'openid profile email roles',
                // Usar PKCE para segurança adicional
                usePkceWithAuthorizationCodeGrant: true,
            },
            // Persistir autorização entre recarregamentos
            persistAuthorization: true,
            // Mostrar duração das requests
            displayRequestDuration: true,
            // Tentar automaticamente após autorizar
            tryItOutEnabled: true,
        },
        customCss: `
      .swagger-ui .topbar { display: none }
      .swagger-ui .info .title { color: #3b4151 }
    `,
        customSiteTitle: 'OEM API - Documentation',
    };

    // Servir o Swagger UI
    app.use(
        '/swagger',
        swaggerUi.serve,
        swaggerUi.setup(swaggerSpec, swaggerUiOptions)
    );

    // Endpoint para obter o spec JSON (útil para ferramentas externas)
    app.get('/swagger.json', (req, res) => {
        res.setHeader('Content-Type', 'application/json');
        res.send(swaggerSpec);
    });

    logger.info(`📚 Swagger docs available at ${getBaseUrl()}/swagger`);
}

function getBaseUrl(): string {
    return process.env.NODE_ENV === 'production'
        ? 'https://vs-gate.dei.isep.ipp.pt:10927'
        : 'http://localhost:3000';
}