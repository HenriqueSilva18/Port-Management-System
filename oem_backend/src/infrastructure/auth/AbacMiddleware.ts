import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from './JwtMiddleware';
import logger from '../../shared/logger/logger';
import { ForbiddenError } from '../../shared/errors/ForbiddenError';
import { UnauthorizedError } from '../../shared/errors/UnauthorizedError';

/**
 * ABAC Policy Definition
 * 
 * Defines an Attribute-Based Access Control policy with:
 * - resource: The resource being accessed (e.g., 'operation-plan', 'incident')
 * - action: The action being performed (e.g., 'create', 'read', 'update', 'delete')
 * - condition: A function that evaluates user and resource attributes
 */
export interface AbacPolicy {
  resource: string;
  action: string;
  condition: (user: any, resourceAttributes?: any) => boolean;
}

/**
 * ABAC Policy Store
 * 
 * Centralized store for all ABAC policies in the system.
 * Policies can be registered and retrieved by resource and action.
 */
class AbacPolicyStore {
  private policies: Map<string, AbacPolicy[]> = new Map();

  /**
   * Register a new ABAC policy
   */
  registerPolicy(policy: AbacPolicy): void {
    const key = `${policy.resource}:${policy.action}`;
    const existing = this.policies.get(key) || [];
    existing.push(policy);
    this.policies.set(key, existing);

    logger.debug('ABAC policy registered', {
      resource: policy.resource,
      action: policy.action,
    });
  }

  /**
   * Get policies for a specific resource and action
   */
  getPolicies(resource: string, action: string): AbacPolicy[] {
    const key = `${resource}:${action}`;
    return this.policies.get(key) || [];
  }

  /**
   * Clear all policies (useful for testing)
   */
  clearPolicies(): void {
    this.policies.clear();
  }
}

// Singleton instance
export const policyStore = new AbacPolicyStore();

/**
 * Attribute-Based Access Control (ABAC) Middleware
 * 
 * Evaluates access based on user attributes, resource attributes, and defined policies.
 * Returns 403 Forbidden if policy evaluation fails.
 * Returns 401 Unauthorized if user is not authenticated.
 * 
 * @param resource - The resource being accessed
 * @param action - The action being performed
 * @param getResourceAttributes - Optional function to extract resource attributes from request
 * @returns Express middleware function
 * 
 * @example
 * // Check if user can update their own operation plan
 * router.put(
 *   '/operation-plans/:id',
 *   checkAbacPolicy('operation-plan', 'update', (req) => ({
 *     ownerId: req.params.ownerId
 *   })),
 *   updateOperationPlan
 * );
 */
export const checkAbacPolicy = (
  resource: string,
  action: string,
  getResourceAttributes?: (req: AuthenticatedRequest) => any
) => {
  return async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      // Check if user is authenticated
      if (!req.user) {
        logger.warn('ABAC check failed: User not authenticated', {
          path: req.path,
          method: req.method,
          resource,
          action,
        });
        throw new UnauthorizedError('Authentication required');
      }

      // Get resource attributes if function provided
      const resourceAttributes = getResourceAttributes
        ? getResourceAttributes(req)
        : {};

      // Get applicable policies
      const policies = policyStore.getPolicies(resource, action);

      // If no policies defined, deny by default (fail-safe)
      if (policies.length === 0) {
        logger.warn('ABAC check failed: No policies defined', {
          userId: req.user.userId,
          resource,
          action,
          path: req.path,
          method: req.method,
        });

        throw new ForbiddenError(
          `Access denied. No policies defined for ${resource}:${action}`
        );
      }

      // Evaluate all policies - user needs to satisfy at least one
      const policyResults = policies.map((policy) => {
        try {
          return policy.condition(req.user, resourceAttributes);
        } catch (policyError) {
          logger.error(
            'Error evaluating ABAC policy',
            policyError instanceof Error ? policyError : undefined,
            {
              resource: policy.resource,
              action: policy.action,
              userId: req.user?.userId,
            }
          );
          return false;
        }
      });

      const accessGranted = policyResults.some((result) => result === true);

      if (!accessGranted) {
        logger.warn('ABAC check failed: Policy evaluation denied access', {
          userId: req.user.userId,
          userRoles: req.user.roles,
          userAttributes: req.user.attributes,
          resource,
          action,
          resourceAttributes,
          path: req.path,
          method: req.method,
        });

        throw new ForbiddenError(
          `Access denied. Insufficient permissions for ${resource}:${action}`
        );
      }

      // Access granted
      logger.debug('ABAC check passed', {
        userId: req.user.userId,
        resource,
        action,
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
        'Unexpected error in ABAC middleware',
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
 * Common ABAC Policy Conditions
 * 
 * Pre-defined condition functions for common access control scenarios.
 */
export const AbacConditions = {
  /**
   * User is the owner of the resource
   */
  isOwner: (ownerIdField: string = 'ownerId') => {
    return (user: any, resourceAttributes: any): boolean => {
      return user.userId === resourceAttributes[ownerIdField];
    };
  },

  /**
   * User has a specific attribute value
   */
  hasAttribute: (attributeName: string, expectedValue: any) => {
    return (user: any): boolean => {
      return user.attributes?.[attributeName] === expectedValue;
    };
  },

  /**
   * User has any of the specified roles
   */
  hasAnyRole: (roles: string[]) => {
    return (user: any): boolean => {
      return roles.some((role) => user.roles?.includes(role));
    };
  },

  /**
   * User has all of the specified roles
   */
  hasAllRoles: (roles: string[]) => {
    return (user: any): boolean => {
      return roles.every((role) => user.roles?.includes(role));
    };
  },

  /**
   * User's department matches resource department
   */
  sameDepartment: (departmentField: string = 'department') => {
    return (user: any, resourceAttributes: any): boolean => {
      return (
        user.attributes?.department === resourceAttributes[departmentField]
      );
    };
  },

  /**
   * User's location matches resource location
   */
  sameLocation: (locationField: string = 'location') => {
    return (user: any, resourceAttributes: any): boolean => {
      return user.attributes?.location === resourceAttributes[locationField];
    };
  },

  /**
   * Combine multiple conditions with AND logic
   */
  and: (...conditions: Array<(user: any, resourceAttributes?: any) => boolean>) => {
    return (user: any, resourceAttributes: any): boolean => {
      return conditions.every((condition) =>
        condition(user, resourceAttributes)
      );
    };
  },

  /**
   * Combine multiple conditions with OR logic
   */
  or: (...conditions: Array<(user: any, resourceAttributes?: any) => boolean>) => {
    return (user: any, resourceAttributes: any): boolean => {
      return conditions.some((condition) =>
        condition(user, resourceAttributes)
      );
    };
  },

  /**
   * Negate a condition
   */
  not: (condition: (user: any, resourceAttributes?: any) => boolean) => {
    return (user: any, resourceAttributes: any): boolean => {
      return !condition(user, resourceAttributes);
    };
  },
};

/**
 * Register default ABAC policies
 * 
 * This function should be called during application initialization
 * to register common ABAC policies for the system.
 */
export const registerDefaultAbacPolicies = (): void => {
  // Example: Admins can do anything
  const adminPolicy: AbacPolicy = {
    resource: '*',
    action: '*',
    condition: (user) => user.roles?.includes('ADMIN'),
  };

  // Example: Users can read their own operation plans
  policyStore.registerPolicy({
    resource: 'operation-plan',
    action: 'read',
    condition: AbacConditions.or(
      AbacConditions.hasAnyRole(['ADMIN', 'PLANNER', 'OPERATOR']),
      AbacConditions.isOwner('createdBy')
    ),
  });

  // Example: Only planners and admins can create operation plans
  policyStore.registerPolicy({
    resource: 'operation-plan',
    action: 'create',
    condition: AbacConditions.hasAnyRole(['ADMIN', 'PLANNER']),
  });

  // Example: Users can update their own operation plans, or admins/planners can update any
  policyStore.registerPolicy({
    resource: 'operation-plan',
    action: 'update',
    condition: AbacConditions.or(
      AbacConditions.hasAnyRole(['ADMIN', 'PLANNER']),
      AbacConditions.isOwner('createdBy')
    ),
  });

  // Example: Only admins can delete operation plans
  policyStore.registerPolicy({
    resource: 'operation-plan',
    action: 'delete',
    condition: AbacConditions.hasAnyRole(['ADMIN']),
  });

  // Example: Operators and above can create incidents
  policyStore.registerPolicy({
    resource: 'incident',
    action: 'create',
    condition: AbacConditions.hasAnyRole(['ADMIN', 'PLANNER', 'OPERATOR']),
  });

  // Example: Anyone authenticated can read incidents
  policyStore.registerPolicy({
    resource: 'incident',
    action: 'read',
    condition: () => true, // Any authenticated user
  });

  logger.info('Default ABAC policies registered');
};
