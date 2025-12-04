# OEM Backend Module

Operations & Execution Management Backend Module - A Node.js/TypeScript service following Onion Architecture (Clean Architecture).

## Overview

This module manages execution data for port operations, allowing tracking and comparison of planned vs. actual operations during vessel visits.

## Architecture

The project follows **Onion Architecture** with clear separation of concerns:

```
src/
├── domain/              # Domain Layer (business logic, entities, value objects)
├── application/         # Application Layer (use cases, DTOs, mappers)
├── infrastructure/      # Infrastructure Layer (database, external APIs, auth)
├── api/                 # API Layer (controllers, routes, middlewares)
├── config/              # Configuration management
└── shared/              # Shared utilities (logger, errors, utils)
```

### Dependency Rule

Dependencies always point inward:
- API → Application → Domain
- Infrastructure → Domain (implements interfaces defined in Domain)
- Domain has no external dependencies

## Getting Started

### Prerequisites

- Node.js v18+
- MongoDB
- npm or yarn

### Installation

```bash
npm install
```

### Configuration

Copy `.env.example` to `.env` and configure the required environment variables:

```bash
cp .env.example .env
```

Required environment variables:
- `PORT` - Server port (default: 3000)
- `NODE_ENV` - Environment (development, production, test)
- `MONGODB_URI` - MongoDB connection string
- `JWT_SECRET` - Secret key for JWT tokens
- `IAM_ISSUER` - IAM issuer URL
- `IAM_JWKS_URI` - IAM JWKS URI for token validation
- `LOG_LEVEL` - Logging level (error, warn, info, debug)

### Running the Application

Development mode (with hot reload):
```bash
npm run dev
```

Production mode:
```bash
npm run build
npm start
```

### Testing

Run all tests:
```bash
npm test
```

Run specific test suites:
```bash
npm run test:unit          # Unit tests
npm run test:integration   # Integration tests
npm run test:e2e          # End-to-end tests
```

Generate coverage report:
```bash
npm run test:coverage
```

## Project Structure

```
oem_backend/
├── src/
│   ├── domain/
│   │   ├── entities/           # Domain entities
│   │   ├── value-objects/      # Value objects
│   │   ├── repositories/       # Repository interfaces
│   │   └── services/           # Domain services
│   ├── application/
│   │   ├── services/           # Application services (use cases)
│   │   ├── dtos/              # Data Transfer Objects
│   │   └── mappers/           # Entity ↔ DTO mappers
│   ├── infrastructure/
│   │   ├── persistence/       # Database implementations
│   │   ├── http/              # External API clients
│   │   └── auth/              # Authentication/Authorization
│   ├── api/
│   │   ├── controllers/       # HTTP controllers
│   │   ├── routes/            # Route definitions
│   │   ├── middlewares/       # Express middlewares
│   │   └── swagger/           # API documentation
│   ├── config/                # Configuration management
│   └── shared/
│       ├── errors/            # Custom error classes
│       ├── logger/            # Logging configuration
│       └── utils/             # Utility functions
├── tests/
│   ├── unit/                  # Unit tests
│   ├── integration/           # Integration tests
│   ├── e2e/                   # End-to-end tests
│   └── property/              # Property-based tests
├── logs/                      # Log files
└── build/                     # Compiled JavaScript (generated)
```

## API Documentation

Once the server is running, access the Swagger documentation at:
```
http://localhost:3000/api-docs
```

### Available Endpoints

#### Operation Plans
- `POST /api/operation-plans` - Create operation plan
- `GET /api/operation-plans` - List operation plans (with filters & pagination)
- `GET /api/operation-plans/:id` - Get operation plan by ID
- `PUT /api/operation-plans/:id` - Update operation plan
- `DELETE /api/operation-plans/:id` - Delete operation plan

#### Vessel Visit Executions
- `POST /api/vessel-visit-executions` - Create vessel visit execution
- `GET /api/vessel-visit-executions` - List executions (with filters & pagination)
- `GET /api/vessel-visit-executions/:id` - Get execution by ID
- `PUT /api/vessel-visit-executions/:id` - Update execution
- `POST /api/vessel-visit-executions/:id/arrival` - Record arrival time
- `POST /api/vessel-visit-executions/:id/departure` - Record departure time
- `GET /api/vessel-visit-executions/:id/compare-plan` - Compare with operation plan

#### Incidents
- `POST /api/incidents` - Create incident
- `GET /api/incidents` - List incidents (with filters & pagination)
- `GET /api/incidents/:id` - Get incident by ID
- `PUT /api/incidents/:id` - Update incident
- `POST /api/incidents/:id/notes` - Add note to incident
- `GET /api/incidents/analytics/frequent` - Get frequent incidents analytics

#### Incident Types
- `POST /api/incident-types` - Create incident type
- `GET /api/incident-types` - List all incident types
- `GET /api/incident-types/:id` - Get incident type by ID
- `PUT /api/incident-types/:id` - Update incident type

#### Complementary Tasks
- `POST /api/complementary-tasks` - Create complementary task
- `GET /api/complementary-tasks` - List tasks (with filters & pagination)
- `GET /api/complementary-tasks/:id` - Get task by ID
- `PUT /api/complementary-tasks/:id` - Update task
- `GET /api/complementary-tasks/analytics/efficiency` - Get efficiency impact analytics

#### Task Categories
- `POST /api/task-categories` - Create task category
- `GET /api/task-categories` - List all task categories
- `GET /api/task-categories/:id` - Get task category by ID
- `PUT /api/task-categories/:id` - Update task category

#### Health Check
- `GET /health` - Health check endpoint (public, no authentication required)

### Authentication

All endpoints (except `/health` and `/api-docs`) require JWT authentication. Include the token in the Authorization header:

```
Authorization: Bearer <your-jwt-token>
```

### Role-Based Access Control (RBAC)

Different endpoints require different roles:
- **ADMIN**: Full access to all operations
- **LOGISTICS_OPERATOR**: Manage operation plans, executions, tasks
- **PORT_AUTHORITY_OFFICER**: Manage incidents and incident types
- **SHIPPING_AGENT**: View operation plans and executions for their vessels
- **VIEWER**: Read-only access to all resources

## Technology Stack

- **Runtime**: Node.js v18+
- **Language**: TypeScript
- **Web Framework**: Express.js
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JWT (with IAM integration)
- **Logging**: Winston
- **Validation**: Joi
- **Testing**: Jest, Supertest, fast-check (property-based testing)
- **Documentation**: Swagger/OpenAPI

## Development Guidelines

### Code Style

- Follow TypeScript strict mode
- Use ESLint and Prettier for code formatting
- Write meaningful commit messages
- Keep functions small and focused

### Testing Strategy

- Write unit tests for domain logic
- Write integration tests for repositories and API endpoints
- Write property-based tests for universal properties
- Aim for 80%+ code coverage

### Logging

Use the centralized logger from `@shared/logger/logger`:

```typescript
import logger from '@shared/logger/logger';

logger.info('Operation completed', { operationId: '123' });
logger.error('Operation failed', error, { operationId: '123' });
```

## License

ISC

## Authors

Development Team
