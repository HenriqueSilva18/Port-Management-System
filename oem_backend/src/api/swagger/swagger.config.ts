// src/api/swagger/swagger.config.ts

import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';
import config from '../../config';

const KEYCLOAK_AUTHORITY = config.auth.keycloak.authority;
const KEYCLOAK_CLIENT_ID = config.auth.keycloak.clientId;
const KEYCLOAK_SCOPE = config.auth.keycloak.scope;

const getBaseUrl = (): string => {
    if (config.server.isProduction) {
        return 'https://vs-gate.dei.isep.ipp.pt:10649';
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
        { url: 'https://vs-gate.dei.isep.ipp.pt:10649', description: 'Production' },
        { url: `http://localhost:${config.server.port}`, description: 'Development' }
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

// Incident Type Schema (US 4.1.12)
generatedSpec.components.schemas.IncidentType = {
    type: 'object',
    properties: {
        code: { type: 'string', example: 'T-INC001', description: 'Unique code in T-INCxxx format' },
        name: { type: 'string', example: 'Equipment Failure' },
        description: { type: 'string', example: 'Mechanical or electrical equipment malfunction' },
        severity: { type: 'string', enum: ['MINOR', 'MAJOR', 'CRITICAL'], example: 'MAJOR' },
        parentId: { type: 'string', nullable: true, example: 'T-INC001', description: 'Parent incident type code (null for root types)' },
        createdAt: { type: 'string', format: 'date-time' }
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

// Scheduling Schemas
generatedSpec.components.schemas.ResourceAssignment = {
    type: 'object',
    properties: {
        resourceId: { type: 'string', example: 'CRANE-001' },
        resourceType: { type: 'string', enum: ['CRANE', 'TUGBOAT', 'PILOT', 'WORKER_TEAM'] },
        resourceName: { type: 'string', example: 'Gantry Crane 1' },
        assignedFrom: { type: 'string', format: 'date-time' },
        assignedTo: { type: 'string', format: 'date-time' },
        quantity: { type: 'integer', example: 1 },
        operationId: { type: 'string', example: 'OP-VVN-001-CARGO-001' }
    }
};

generatedSpec.components.schemas.VvnSummary = {
    type: 'object',
    properties: {
        vvnId: { type: 'string', example: 'VVN-001' },
        vesselId: { type: 'string', example: 'IMO1234567' },
        vesselName: { type: 'string', example: 'MV Atlantic Star' },
        estimatedArrival: { type: 'string', format: 'date-time' },
        estimatedDeparture: { type: 'string', format: 'date-time' },
        berthId: { type: 'string', example: 'BERTH-A1' }
    }
};

generatedSpec.components.schemas.ScheduledPlannedOperation = {
    type: 'object',
    properties: {
        operationId: { type: 'string', example: 'OP-VVN-001-CARGO-001' },
        cargoType: { type: 'string', example: 'CONTAINERS' },
        quantity: { type: 'integer', example: 500 },
        estimatedDuration: { type: 'integer', example: 7200, description: 'Duration in seconds' },
        assignedResources: { type: 'array', items: { type: 'string' }, example: ['CRANE-001', 'WORKERS-001'] },
        scheduledStart: { type: 'string', format: 'date-time' },
        scheduledEnd: { type: 'string', format: 'date-time' }
    }
};

generatedSpec.components.schemas.PlanMetadata = {
    type: 'object',
    properties: {
        creationDate: { type: 'string', format: 'date-time' },
        author: { type: 'string', example: 'Operator Name' },
        authorId: { type: 'string', example: 'user-123' },
        authorEmail: { type: 'string', example: 'user-123@example.com' },
        algorithmUsed: { type: 'string', enum: ['simple', 'optimal'], example: 'simple' }
    }
};

generatedSpec.components.schemas.GeneratePlanResponse = {
    type: 'object',
    properties: {
        id: { type: 'string', example: 'SCHED-ABC12345' },
        targetDate: { type: 'string', format: 'date-time' },
        vvnCount: { type: 'integer', example: 3 },
        vvnSummaries: { type: 'array', items: { $ref: '#/components/schemas/VvnSummary' } },
        plannedOperations: { type: 'array', items: { $ref: '#/components/schemas/ScheduledPlannedOperation' } },
        resourceAssignments: { type: 'array', items: { $ref: '#/components/schemas/ResourceAssignment' } },
        metadata: { $ref: '#/components/schemas/PlanMetadata' },
        warnings: { type: 'array', items: { type: 'string' } }
    }
};

generatedSpec.components.schemas.SavePlanResponse = {
    type: 'object',
    properties: {
        success: { type: 'boolean', example: true },
        savedPlanId: { type: 'string', example: 'OPL0000001' },
        message: { type: 'string', example: 'Operation plan saved successfully' },
        savedAt: { type: 'string', format: 'date-time' }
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