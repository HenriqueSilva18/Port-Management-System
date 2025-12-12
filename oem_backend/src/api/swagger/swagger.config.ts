// src/api/swagger/swagger.config.ts

import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';
import config from '../../config';

const KEYCLOAK_AUTHORITY = config.auth.keycloak.authority;
const KEYCLOAK_CLIENT_ID = config.auth.keycloak.clientId;
const KEYCLOAK_SCOPE = config.auth.keycloak.scope;

const getBaseUrl = (): string => {
    if (config.server.isProduction) {
        return 'https://vs-gate.dei.isep.ipp.pt:10927';
    }
    return `http://localhost:${config.server.port}`;
};

const REDIRECT_URL = `${getBaseUrl()}/swagger/oauth2-redirect.html`;
const AUTHORIZATION_URL = `${KEYCLOAK_AUTHORITY}/protocol/openid-connect/auth`;
const TOKEN_URL = `${KEYCLOAK_AUTHORITY}/protocol/openid-connect/token`;

console.log('Keycloak OAuth2 Configuration:');
console.log('   Client ID:', KEYCLOAK_CLIENT_ID);
console.log('   Redirect URL:', REDIRECT_URL);

const swaggerDefinition = {
    openapi: '3.0.0',
    info: {
        title: 'OEM Backend API',
        version: '1.0.0',
        description: 'Operations & Execution Management Backend Module API',
    },
    servers: [
        { url: `http://localhost:${config.server.port}`, description: 'Development' },
        { url: 'https://vs-gate.dei.isep.ipp.pt:10927', description: 'Production' }
    ],
    components: {
        securitySchemes: {
            bearerAuth: {
                type: 'http',
                scheme: 'bearer',
                bearerFormat: 'JWT',
                description: 'Enter your JWT token. Get it from /swagger/login'
            }
        },
    },
    security: [
        { bearerAuth: [] }
    ],
};

const swaggerOptions: swaggerJsdoc.Options = {
    definition: swaggerDefinition,
    apis: ['./src/api/routes/*.ts', './src/api/controllers/*.ts', './src/loaders/*.ts']
};

let generatedSpec = swaggerJsdoc(swaggerOptions) as any;

// Garantir components
if (!generatedSpec.components) generatedSpec.components = {};
if (!generatedSpec.components.securitySchemes) generatedSpec.components.securitySchemes = {};
if (!generatedSpec.components.schemas) generatedSpec.components.schemas = {};
if (!generatedSpec.components.responses) generatedSpec.components.responses = {};

// Security schemes
generatedSpec.components.securitySchemes.bearerAuth = {
    type: 'http',
    scheme: 'bearer',
    bearerFormat: 'JWT',
    description: 'Enter your JWT token. Get it from /swagger/login'
};

// Schemas
generatedSpec.components.schemas.VesselVisitExecution = {
    type: 'object',
    properties: {
        id: { type: 'string', example: 'VVE0000001' },
        vesselId: { type: 'string', example: 'VSL001' },
        operationPlanId: { type: 'string', example: 'OPL0000001' },
        actualArrival: { type: 'string', format: 'date-time' },
        actualDeparture: { type: 'string', format: 'date-time' },
        status: { type: 'string', enum: ['IN_PROGRESS', 'COMPLETED', 'CANCELLED'] },
        executedOperations: { type: 'array', items: { $ref: '#/components/schemas/ExecutedOperation' } },
        createdAt: { type: 'string', format: 'date-time' },
        updatedAt: { type: 'string', format: 'date-time' }
    }
};

generatedSpec.components.schemas.ExecutedOperation = {
    type: 'object',
    properties: {
        operationId: { type: 'string' },
        operationType: { type: 'string', enum: ['LOADING', 'UNLOADING'] },
        startTime: { type: 'string', format: 'date-time' },
        endTime: { type: 'string', format: 'date-time' },
        containersProcessed: { type: 'integer' },
        status: { type: 'string', enum: ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'] }
    }
};

// Responses
generatedSpec.components.responses.UnauthorizedError = {
    description: 'Authentication required',
    content: {
        'application/json': {
            schema: {
                type: 'object',
                properties: {
                    error: { type: 'string', example: 'Unauthorized' },
                    message: { type: 'string', example: 'Authentication token is missing or invalid' }
                }
            }
        }
    }
};

generatedSpec.components.responses.NotFoundError = {
    description: 'Resource not found',
    content: {
        'application/json': {
            schema: {
                type: 'object',
                properties: {
                    error: { type: 'string', example: 'Not Found' },
                    message: { type: 'string', example: 'Resource not found' }
                }
            }
        }
    }
};

generatedSpec.components.responses.ValidationError = {
    description: 'Validation error',
    content: {
        'application/json': {
            schema: {
                type: 'object',
                properties: {
                    error: { type: 'string', example: 'Bad Request' },
                    message: { type: 'string', example: 'Validation failed' },
                    details: { type: 'array', items: { type: 'string' } }
                }
            }
        }
    }
};

generatedSpec.components.responses.InternalServerError = {
    description: 'Internal server error',
    content: {
        'application/json': {
            schema: {
                type: 'object',
                properties: {
                    error: { type: 'string', example: 'Internal Server Error' },
                    message: { type: 'string', example: 'An unexpected error occurred' }
                }
            }
        }
    }
};

export const swaggerSpec = generatedSpec;

export const swaggerUiOptions: swaggerUi.SwaggerUiOptions = {
    swaggerOptions: {
        persistAuthorization: true,
    },
    customCss: `
        .swagger-ui .topbar { display: none }
        .swagger-ui .auth-btn-wrapper { justify-content: center !important; padding: 20px 0 10px 0 !important; }
        .swagger-ui .auth-btn-wrapper .authorize { font-size: 16px !important; padding: 12px 40px !important; background-color: #49cc90 !important; border-color: #49cc90 !important; color: white !important; }
    `,
    customSiteTitle: 'OEM API'
};

export { KEYCLOAK_CLIENT_ID, KEYCLOAK_SCOPE, getBaseUrl, AUTHORIZATION_URL, TOKEN_URL };