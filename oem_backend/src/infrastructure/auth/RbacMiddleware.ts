import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from './JwtMiddleware';
import logger from '../../shared/logger/logger';
import { ForbiddenError } from '../../shared/errors/ForbiddenError';
import { UnauthorizedError } from '../../shared/errors/UnauthorizedError';

/**
 * Role-Based Access Control (RBAC) Middleware
 * 
 * Verifies that the authenticated user has at least one of the required roles.
 * Returns 403 Forbidden if user doesn't have the necessary role.
 * Returns 401 Unauthorized if user is not authenticated.
 * 
 * @param allowedRoles - Array of roles that are allowed to access the resource
 * @returns Express middleware function
 * 
 * @example
 * // Single role
 * router.post('/operation-plans', requireRole('PLANNER'), createOperationPlan);
 * 
 * @example
 * // Multiple roles (user needs at least one)
 * router.delete('/operation-plans/:id', requireRole('ADMIN', 'PLANNER'), deleteOperationPlan);
 */
export const requireRole = (...allowedRoles: string[]) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      if (process.env.SKIP_AUTH === 'true') {
        return next();
      }

      // Check if user is authenticated
      if (!req.user) {
        logger.warn('RBAC check failed: User not authenticated', {
          path: req.path,
          method: req.method,
          requiredRoles: allowedRoles,
        });
        throw new UnauthorizedError('Authentication required');
      }

      // Get user roles
      const userRoles = req.user.roles || [];

      // Check if user has at least one of the required roles
      const hasRequiredRole = allowedRoles.some((role) =>
        userRoles.includes(role)
      );

      if (!hasRequiredRole) {
        logger.warn('RBAC check failed: Insufficient permissions', {
          userId: req.user.userId,
          userRoles,
          requiredRoles: allowedRoles,
          path: req.path,
          method: req.method,
        });

        throw new ForbiddenError(
          `Access denied. Required role(s): ${allowedRoles.join(', ')}`
        );
      }

      // User has required role, proceed
      logger.debug('RBAC check passed', {
        userId: req.user.userId,
        userRoles,
        requiredRoles: allowedRoles,
        path: req.path,
        method: req.method,
      });

      next();
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        res.status(401).json({
          error: 'Unauthorized',
          message: error.message,
        });
        return;
      }

      if (error instanceof ForbiddenError) {
        res.status(403).json({
          error: 'Forbidden',
          message: error.message,
        });
        return;
      }

      logger.error(
        'Unexpected error in RBAC middleware',
        error instanceof Error ? error : undefined,
        {
          path: req.path,
          method: req.method,
        }
      );

      res.status(500).json({
        error: 'Internal Server Error',
        message: 'Authorization check failed',
      });
    }
  };
};

/**
 * Check if user has a specific role
 * 
 * Utility function to check if the authenticated user has a specific role.
 * Can be used within route handlers for additional role checks.
 * 
 * @param req - Authenticated request
 * @param role - Role to check
 * @returns true if user has the role, false otherwise
 */
export const hasRole = (req: AuthenticatedRequest, role: string): boolean => {
  if (!req.user) {
    return false;
  }
  return req.user.roles.includes(role);
};

/**
 * Check if user has all specified roles
 * 
 * @param req - Authenticated request
 * @param roles - Array of roles to check
 * @returns true if user has all roles, false otherwise
 */
export const hasAllRoles = (req: AuthenticatedRequest, roles: string[]): boolean => {
  if (!req.user) {
    return false;
  }
  return roles.every((role) => req.user!.roles.includes(role));
};

/**
 * Check if user has any of the specified roles
 * 
 * @param req - Authenticated request
 * @param roles - Array of roles to check
 * @returns true if user has at least one role, false otherwise
 */
export const hasAnyRole = (req: AuthenticatedRequest, roles: string[]): boolean => {
  if (!req.user) {
    return false;
  }
  return roles.some((role) => req.user!.roles.includes(role));
};

/**
 * Require all specified roles
 * 
 * Middleware that requires the user to have ALL specified roles.
 * 
 * @param requiredRoles - Array of roles that are all required
 * @returns Express middleware function
 */
export const requireAllRoles = (...requiredRoles: string[]) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      if (!req.user) {
        throw new UnauthorizedError('Authentication required');
      }

      const userRoles = req.user.roles || [];
      const hasAllRequiredRoles = requiredRoles.every((role) =>
        userRoles.includes(role)
      );

      if (!hasAllRequiredRoles) {
        logger.warn('RBAC check failed: Missing required roles', {
          userId: req.user.userId,
          userRoles,
          requiredRoles,
          path: req.path,
          method: req.method,
        });

        throw new ForbiddenError(
          `Access denied. All required roles: ${requiredRoles.join(', ')}`
        );
      }

      logger.debug('RBAC check passed (all roles)', {
        userId: req.user.userId,
        userRoles,
        requiredRoles,
        path: req.path,
        method: req.method,
      });

      next();
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        res.status(401).json({
          error: 'Unauthorized',
          message: error.message,
        });
        return;
      }

      if (error instanceof ForbiddenError) {
        res.status(403).json({
          error: 'Forbidden',
          message: error.message,
        });
        return;
      }

      logger.error(
        'Unexpected error in RBAC middleware',
        error instanceof Error ? error : undefined,
        {
          path: req.path,
          method: req.method,
        }
      );

      res.status(500).json({
        error: 'Internal Server Error',
        message: 'Authorization check failed',
      });
    }
  };
};
