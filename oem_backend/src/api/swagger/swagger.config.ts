/**
 * Swagger/OpenAPI Configuration
 * Configures API documentation using OpenAPI 3.0 specification
 */

import swaggerJsdoc from 'swagger-jsdoc';
import config from '../../config';

const swaggerOptions: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'OEM Backend API',
      version: '1.0.0',
      description: 'Operations & Execution Management Backend Module API - Manages execution data for port operations, including operation plans, vessel visit executions, incidents, and complementary tasks.',
      contact: {
        name: 'Development Team',
        email: 'dev@portlogistics.com'
      },
      license: {
        name: 'ISC',
        url: 'https://opensource.org/licenses/ISC'
      }
    },
    servers: [
      {
        url: `http://localhost:${config.server.port}`,
        description: 'Development server'
      },
      {
        url: 'https://api.portlogistics.com',
        description: 'Production server'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'JWT token obtained from IAM service'
        }
      },
      schemas: {
        // Operation Plan Schemas
        PlannedOperation: {
          type: 'object',
          required: ['operationId', 'cargoType', 'quantity', 'estimatedDuration', 'assignedResources', 'scheduledStart', 'scheduledEnd'],
          properties: {
            operationId: { type: 'string', example: 'OP001' },
            cargoType: { type: 'string', example: 'CONTAINER' },
            quantity: { type: 'number', example: 150 },
            estimatedDuration: { type: 'number', description: 'Duration in seconds', example: 7200 },
            assignedResources: { type: 'array', items: { type: 'string' }, example: ['CRANE001', 'TRUCK005'] },
            scheduledStart: { type: 'string', format: 'date-time', example: '2025-01-15T08:00:00Z' },
            scheduledEnd: { type: 'string', format: 'date-time', example: '2025-01-15T10:00:00Z' }
          }
        },
        OperationPlan: {
          type: 'object',
          properties: {
            id: { type: 'string', pattern: '^OPL\\d{7}$', example: 'OPL0000001' },
            vesselVisitId: { type: 'string', example: 'VVN0000001' },
            plannedOperations: { type: 'array', items: { $ref: '#/components/schemas/PlannedOperation' } },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' }
          }
        },
        CreateOperationPlan: {
          type: 'object',
          required: ['vesselVisitId', 'plannedOperations'],
          properties: {
            vesselVisitId: { type: 'string', example: 'VVN0000001' },
            plannedOperations: { type: 'array', items: { $ref: '#/components/schemas/PlannedOperation' }, minItems: 1 }
          }
        },
        
        // Vessel Visit Execution Schemas
        ExecutedOperation: {
          type: 'object',
          required: ['operationId', 'cargoType', 'quantity', 'actualDuration', 'resourcesUsed', 'actualStart', 'actualEnd'],
          properties: {
            operationId: { type: 'string', example: 'OP001' },
            cargoType: { type: 'string', example: 'CONTAINER' },
            quantity: { type: 'number', example: 145 },
            actualDuration: { type: 'number', description: 'Duration in seconds', example: 7500 },
            resourcesUsed: { type: 'array', items: { type: 'string' }, example: ['CRANE001', 'TRUCK005'] },
            actualStart: { type: 'string', format: 'date-time', example: '2025-01-15T08:15:00Z' },
            actualEnd: { type: 'string', format: 'date-time', example: '2025-01-15T10:20:00Z' }
          }
        },
        VesselVisitExecution: {
          type: 'object',
          properties: {
            id: { type: 'string', pattern: '^VVE\\d{7}$', example: 'VVE0000001' },
            vesselId: { type: 'string', example: 'VSL001' },
            operationPlanId: { type: 'string', pattern: '^OPL\\d{7}$', example: 'OPL0000001' },
            actualArrival: { type: 'string', format: 'date-time' },
            actualDeparture: { type: 'string', format: 'date-time' },
            executedOperations: { type: 'array', items: { $ref: '#/components/schemas/ExecutedOperation' } },
            status: { type: 'string', enum: ['IN_PROGRESS', 'COMPLETED', 'CANCELLED'] },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' }
          }
        },
        
        // Incident Schemas
        Incident: {
          type: 'object',
          properties: {
            id: { type: 'string', pattern: '^INC\\d{7}$', example: 'INC0000001' },
            vesselVisitExecutionId: { type: 'string', pattern: '^VVE\\d{7}$' },
            incidentTypeId: { type: 'string', example: 'INCTYPE0001' },
            occurredAt: { type: 'string', format: 'date-time' },
            severity: { type: 'string', enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] },
            description: { type: 'string', maxLength: 1000 },
            status: { type: 'string', enum: ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'] },
            notes: { type: 'array', items: { type: 'object' } },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' }
          }
        },
        IncidentType: {
          type: 'object',
          properties: {
            id: { type: 'string', pattern: '^INCTYPE\\d{4}$', example: 'INCTYPE0001' },
            name: { type: 'string', maxLength: 100 },
            description: { type: 'string', maxLength: 500 },
            category: { type: 'string', enum: ['OPERATIONAL', 'SAFETY', 'EQUIPMENT', 'WEATHER', 'OTHER'] },
            createdAt: { type: 'string', format: 'date-time' }
          }
        },
        
        // Complementary Task Schemas
        ComplementaryTask: {
          type: 'object',
          properties: {
            id: { type: 'string', pattern: '^CTASK\\d{7}$', example: 'CTASK0000001' },
            vesselVisitExecutionId: { type: 'string', pattern: '^VVE\\d{7}$' },
            categoryId: { type: 'string', example: 'TCAT0001' },
            description: { type: 'string', maxLength: 500 },
            duration: { type: 'number', description: 'Duration in seconds' },
            resourcesUsed: { type: 'array', items: { type: 'string' } },
            status: { type: 'string', enum: ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'] },
            observations: { type: 'string', maxLength: 1000 },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' }
          }
        },
        TaskCategory: {
          type: 'object',
          properties: {
            id: { type: 'string', pattern: '^TCAT\\d{4}$', example: 'TCAT0001' },
            name: { type: 'string', maxLength: 100 },
            description: { type: 'string', maxLength: 500 },
            type: { type: 'string', enum: ['INSPECTION', 'MAINTENANCE', 'CLEANING', 'SECURITY', 'OTHER'] },
            createdAt: { type: 'string', format: 'date-time' }
          }
        },
        
        // Error Schemas
        ValidationError: {
          type: 'object',
          properties: {
            error: { type: 'string', example: 'Validation Error' },
            message: { type: 'string', example: 'Invalid input data' },
            details: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  field: { type: 'string' },
                  message: { type: 'string' }
                }
              }
            }
          }
        },
        Error: {
          type: 'object',
          properties: {
            error: { type: 'string' },
            message: { type: 'string' }
          }
        }
      },
      responses: {
        UnauthorizedError: {
          description: 'Authentication token is missing or invalid',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/Error' },
              example: { error: 'Unauthorized', message: 'Invalid or missing authentication token' }
            }
          }
        },
        ForbiddenError: {
          description: 'User does not have required permissions',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/Error' },
              example: { error: 'Forbidden', message: 'Insufficient permissions to perform this operation' }
            }
          }
        },
        NotFoundError: {
          description: 'Resource not found',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/Error' },
              example: { error: 'Not Found', message: 'Operation Plan with id OPL0000001 not found' }
            }
          }
        },
        ValidationError: {
          description: 'Validation error',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ValidationError' }
            }
          }
        },
        InternalServerError: {
          description: 'Internal server error',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/Error' },
              example: { error: 'Internal Server Error', message: 'An unexpected error occurred' }
            }
          }
        }
      }
    },
    security: [
      {
        bearerAuth: []
      }
    ],
    tags: [
      {
        name: 'Operation Plans',
        description: 'Endpoints for managing operation plans'
      },
      {
        name: 'Vessel Visit Executions',
        description: 'Endpoints for managing vessel visit executions'
      },
      {
        name: 'Incidents',
        description: 'Endpoints for managing incidents'
      },
      {
        name: 'Incident Types',
        description: 'Endpoints for managing incident types'
      },
      {
        name: 'Complementary Tasks',
        description: 'Endpoints for managing complementary tasks'
      },
      {
        name: 'Task Categories',
        description: 'Endpoints for managing task categories'
      },
      {
        name: 'Health',
        description: 'Health check endpoints'
      }
    ]
  },
  apis: [
    './src/api/routes/*.ts',
    './src/api/controllers/*.ts'
  ]
};

export const swaggerSpec = swaggerJsdoc(swaggerOptions);
