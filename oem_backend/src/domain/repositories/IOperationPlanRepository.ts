import { OperationPlan } from '../entities/OperationPlan';
import { OperationPlanId } from '../value-objects/OperationPlanId';

/**
 * Filters for querying operation plans
 */
export interface PlanFilters {
  notificationId?: string;
  createdAfter?: Date;
  createdBefore?: Date;
}

/**
 * Enhanced filters for advanced operation plan queries
 */
export interface EnhancedPlanFilters extends PlanFilters {
  // Date range filters
  targetDateStart?: Date;
  targetDateEnd?: Date;

  // Status filters
  statuses?: string[];

  // Operation type filter
  operationType?: 'LOADING' | 'UNLOADING';
}

/**
 * Sort options for flexible sorting
 */
export interface SortOptions {
  field: 'startTime' | 'createdAt' | 'sequenceNumber';
  order: 'asc' | 'desc';
}

/**
 * Pagination parameters
 */
export interface Pagination {
  page: number;
  limit: number;
}

/**
 * Enhanced pagination with sorting support
 */
export interface EnhancedPagination extends Pagination {
  sortBy?: SortOptions;
}

/**
 * Repository interface for Operation Plans
 * Defines contract for persistence operations
 */
export interface IOperationPlanRepository {
  /**
   * Save a new operation plan
   */
  save(plan: OperationPlan): Promise<OperationPlan>;

  /**
   * Find operation plan by ID
   */
  findById(id: OperationPlanId): Promise<OperationPlan | null>;

  /**
   * Find operation plan by Notification ID (1:1 relationship)
   */
  findByNotificationId(notificationId: string): Promise<OperationPlan | null>;

  /**
   * Find all operation plans with optional filters and pagination
   */
  findAll(filters?: PlanFilters, pagination?: Pagination): Promise<OperationPlan[]>;

  /**
   * Update an existing operation plan
   */
  update(plan: OperationPlan): Promise<OperationPlan>;

  /**
   * Delete an operation plan
   */
  delete(id: OperationPlanId): Promise<void>;

  /**
   * Count total operation plans matching filters
   */
  count(filters?: PlanFilters): Promise<number>;
}

// Re-export for backwards compatibility
export { PlanFilters as OperationPlanPagination };
