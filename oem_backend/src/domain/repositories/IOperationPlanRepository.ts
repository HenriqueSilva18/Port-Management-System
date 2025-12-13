import { OperationPlan } from '../entities/OperationPlan';
import { OperationPlanId } from '../value-objects/OperationPlanId';

/**
 * Filters for querying operation plans
 */
export interface PlanFilters {
  vesselVisitId?: string;
  createdAfter?: Date;
  createdBefore?: Date;
}

/**
 * Pagination parameters
 */
export interface Pagination {
  page: number;
  limit: number;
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
