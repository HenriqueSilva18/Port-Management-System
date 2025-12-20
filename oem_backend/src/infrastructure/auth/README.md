# Authentication and Authorization Middleware

This directory contains the authentication and authorization middleware for the OEM Backend Module.

## Components

### 1. JWT Middleware (`JwtMiddleware.ts`)

Validates JWT tokens using JWKS from the IAM service.

**Features:**
- Validates JWT tokens from Authorization header
- Fetches public keys from IAM JWKS endpoint
- Extracts user claims (userId, email, roles, attributes)
- Returns 401 Unauthorized for invalid/missing tokens
- Supports optional authentication for public endpoints

**Usage:**
```typescript
import { jwtAuthMiddleware, optionalJwtAuthMiddleware } from '@infrastructure/auth';

// Require authentication
router.get('/protected', jwtAuthMiddleware, handler);

// Optional authentication
router.get('/public', optionalJwtAuthMiddleware, handler);
```

**Configuration:**
Requires the following environment variables:
- `IAM_JWKS_URI`: JWKS endpoint URL
- `IAM_ISSUER`: Expected token issuer

### 2. RBAC Middleware (`RbacMiddleware.ts`)

Role-Based Access Control middleware that checks user roles.

**Features:**
- Verifies user has required role(s)
- Supports single or multiple roles (OR logic)
- Supports requiring all roles (AND logic)
- Returns 403 Forbidden for insufficient permissions
- Utility functions for role checking

**Usage:**
```typescript
import { requireRole, requireAllRoles } from '@infrastructure/auth';

// User needs at least one of these roles
router.post('/operation-plans', requireRole('ADMIN', 'PLANNER'), createPlan);

// User needs all of these roles
router.delete('/critical', requireAllRoles('ADMIN', 'SUPERVISOR'), deleteCritical);
```

**Available Roles:**
- `ADMIN`: Full system access
- `PLANNER`: Can create and manage operation plans
- `OPERATOR`: Can execute operations and report incidents
- `VIEWER`: Read-only access

### 3. ABAC Middleware (`AbacMiddleware.ts`)

Attribute-Based Access Control middleware for fine-grained authorization.

**Features:**
- Policy-based access control
- Evaluates user and resource attributes
- Supports complex conditions (AND, OR, NOT)
- Pre-defined condition helpers
- Centralized policy store

**Usage:**
```typescript
import { checkAbacPolicy, policyStore, AbacConditions } from '@infrastructure/auth';

// Register a policy
policyStore.registerPolicy({
  resource: 'operation-plan',
  action: 'update',
  condition: AbacConditions.or(
    AbacConditions.hasAnyRole(['ADMIN', 'PLANNER']),
    AbacConditions.isOwner('createdBy')
  ),
});

// Use in route
router.put(
  '/operation-plans/:id',
  checkAbacPolicy('operation-plan', 'update', (req) => ({
    createdBy: req.params.createdBy
  })),
  updatePlan
);
```

**Pre-defined Conditions:**
- `isOwner(field)`: User owns the resource
- `hasAttribute(name, value)`: User has specific attribute
- `hasAnyRole(roles)`: User has any of the roles
- `hasAllRoles(roles)`: User has all roles
- `sameDepartment(field)`: User in same department
- `sameLocation(field)`: User in same location
- `and(...conditions)`: Combine with AND logic
- `or(...conditions)`: Combine with OR logic
- `not(condition)`: Negate condition

## Integration

### 1. Initialize ABAC Policies

In your application startup (`app.ts` or `server.ts`):

```typescript
import { registerDefaultAbacPolicies } from '@infrastructure/auth';

// Register default policies
registerDefaultAbacPolicies();
```

### 2. Protect Routes

Combine middleware for layered security:

```typescript
import { jwtAuthMiddleware, requireRole, checkAbacPolicy } from '@infrastructure/auth';

// Layer 1: Authentication
// Layer 2: Role-based authorization
// Layer 3: Attribute-based authorization
router.put(
  '/operation-plans/:id',
  jwtAuthMiddleware,
  requireRole('PLANNER', 'ADMIN'),
  checkAbacPolicy('operation-plan', 'update', (req) => ({
    createdBy: req.body.createdBy
  })),
  updateOperationPlan
);
```

### 3. Access User Information

In route handlers:

```typescript
import { AuthenticatedRequest } from '@infrastructure/auth';

const handler = (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user?.userId;
  const roles = req.user?.roles;
  const email = req.user?.email;
  
  // Use user information
};
```

## Error Responses

### 401 Unauthorized
Returned when:
- No Authorization header present
- Invalid token format
- Token expired
- Token signature invalid

```json
{
  "error": "Unauthorized",
  "message": "Token has expired"
}
```

### 403 Forbidden
Returned when:
- User lacks required role
- ABAC policy evaluation fails

```json
{
  "error": "Forbidden",
  "message": "Access denied. Required role(s): ADMIN, PLANNER"
}
```

## Testing

### Unit Tests
Test middleware in isolation with mocked requests:

```typescript
import { jwtAuthMiddleware } from '@infrastructure/auth';

describe('JWT Middleware', () => {
  it('should reject requests without token', async () => {
    const req = { headers: {} };
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    
    await jwtAuthMiddleware(req, res, jest.fn());
    
    expect(res.status).toHaveBeenCalledWith(401);
  });
});
```

### Integration Tests
Test with real JWT tokens and policies:

```typescript
import request from 'supertest';
import app from '@app';

describe('Protected Routes', () => {
  it('should allow access with valid token and role', async () => {
    const token = generateTestToken({ roles: ['PLANNER'] });
    
    const response = await request(app)
      .post('/api/operation-plans')
      .set('Authorization', `Bearer ${token}`)
      .send(planData);
    
    expect(response.status).toBe(201);
  });
});
```

## Security Considerations

1. **Token Validation**: Always validate tokens using JWKS from IAM
2. **HTTPS Only**: Use HTTPS in production to protect tokens in transit
3. **Token Expiration**: Tokens should have reasonable expiration times
4. **Role Hierarchy**: Consider implementing role hierarchy if needed
5. **Audit Logging**: All authorization failures are logged for security monitoring
6. **Fail-Safe**: ABAC denies access by default if no policies are defined

## Troubleshooting

### "Missing Authorization header"
- Ensure client sends `Authorization: Bearer <token>` header
- Check if endpoint requires authentication

### "Token verification failed"
- Verify IAM_JWKS_URI is correct and accessible
- Check token hasn't expired
- Ensure token issuer matches IAM_ISSUER

### "Access denied"
- Verify user has required roles in token
- Check ABAC policies are registered correctly
- Review logs for detailed authorization failure reasons
