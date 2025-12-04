# Swagger Documentation

This directory contains the Swagger/OpenAPI configuration for the OEM Backend API.

## Configuration

The main configuration is in `swagger.config.ts`, which defines:
- API metadata (title, version, description)
- Server URLs (development and production)
- Security schemes (JWT Bearer authentication)
- Common schemas for all entities
- Reusable response definitions
- API tags for grouping endpoints

## Accessing the Documentation

Once the server is running, access the Swagger UI at:
- Development: `http://localhost:3000/api-docs`
- Production: `https://api.portlogistics.com/api-docs`

## Adding Documentation to Endpoints

To document an endpoint, add JSDoc comments with Swagger annotations above the controller method:

```typescript
/**
 * @swagger
 * /api/operation-plans:
 *   post:
 *     summary: Create a new operation plan
 *     tags: [Operation Plans]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateOperationPlan'
 *     responses:
 *       201:
 *         description: Operation plan created successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/OperationPlan'
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 */
create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  // Implementation
};
```

## Available Schemas

All schemas are defined in `swagger.config.ts` under `components.schemas`:

- **Operation Plans**: `OperationPlan`, `CreateOperationPlan`, `PlannedOperation`
- **Vessel Visit Executions**: `VesselVisitExecution`, `ExecutedOperation`
- **Incidents**: `Incident`, `IncidentType`
- **Complementary Tasks**: `ComplementaryTask`, `TaskCategory`
- **Errors**: `Error`, `ValidationError`

## Available Responses

Common responses are defined in `components.responses`:

- `UnauthorizedError` (401)
- `ForbiddenError` (403)
- `NotFoundError` (404)
- `ValidationError` (400)
- `InternalServerError` (500)

## Tags

Endpoints are grouped by the following tags:

- Operation Plans
- Vessel Visit Executions
- Incidents
- Incident Types
- Complementary Tasks
- Task Categories
- Health
