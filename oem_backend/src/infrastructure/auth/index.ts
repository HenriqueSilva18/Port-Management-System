/**
 * Authentication and Authorization Middleware
 * 
 * This module exports all authentication and authorization middleware
 * for the OEM Backend Module.
 */

// JWT Authentication
export {
  jwtAuthMiddleware,
  optionalJwtAuthMiddleware,
  UserClaims,
  AuthenticatedRequest,
} from './JwtMiddleware';

// RBAC (Role-Based Access Control)
export {
  requireRole,
  requireAllRoles,
  hasRole,
  hasAllRoles,
  hasAnyRole,
} from './RbacMiddleware';

// ABAC (Attribute-Based Access Control)
export {
  checkAbacPolicy,
  policyStore,
  registerDefaultAbacPolicies,
  AbacPolicy,
  AbacConditions,
} from './AbacMiddleware';
