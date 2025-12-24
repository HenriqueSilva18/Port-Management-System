import { OperationPlan } from '../entities/OperationPlan';
import { OperationPlanId } from '../value-objects/OperationPlanId';

/**
 * Plan status enum
 */
export enum PlanStatus {
  DRAFT = 'DRAFT',
  SAVED = 'SAVED',
  ACTIVE = 'ACTIVE',
  COMPLETED = 'COMPLETED'
}

/**
 * Filters for querying operation plans
 */
export interface PlanFilters {
  vesselVisitId?: string;
  createdAfter?: Date;
  createdBefore?: Date;
}

/**
 * Enhanced filters for advanced operation plan queries
 * Extends base PlanFilters with date range, vessel, dock, and status filters
 */
export interface EnhancedPlanFilters extends PlanFilters {
  // Date range filters
  targetDateStart?: Date;
  targetDateEnd?: Date;

  // Vessel filters
  vesselId?: string;
  vesselName?: string; // Partial match support

  // Dock filters
  dockIds?: string[]; // Support multiple docks

  // Status filters
  statuses?: PlanStatus[];
}

/**
 * Sort options for flexible sorting
 */
export interface SortOptions {
  field: 'startTime' | 'vesselName' | 'expectedDelay' | 'createdAt';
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
 * Extends base Pagination with optional sort options
 */
export interface EnhancedPagination extends Pagination {
  sortBy?: SortOptions;
}

/**
 * Repository interface for Operation Plans
 * Defines contract for persistence operations
 * Implementation will be in infrastructure layer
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
   * Find operation plan by Vessel Visit ID
   */
  findByVesselVisitId(vesselVisitId: string): Promise<OperationPlan | null>;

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
