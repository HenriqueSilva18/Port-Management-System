import { VesselVisitExecution, ExecutionStatus } from '../entities/VesselVisitExecution';
import { VesselVisitExecutionId } from '../value-objects/VesselVisitExecutionId';
import { OperationPlanId } from '../value-objects/OperationPlanId';

/**
 * Filters for querying vessel visit executions
 */
export interface ExecutionFilters {
  vesselId?: string;
  operationPlanId?: OperationPlanId;
  status?: ExecutionStatus;
  arrivalAfter?: Date;
  arrivalBefore?: Date;
  departureAfter?: Date;
  departureBefore?: Date;
}

/**
 * Pagination parameters
 */
export interface Pagination {
  page: number;
  limit: number;
}

/**
 * Repository interface for Vessel Visit Executions
 * Defines contract for persistence operations
 * Implementation will be in infrastructure layer
 */
export interface IVesselVisitExecutionRepository {
  /**
   * Save a new vessel visit execution
   */
  save(execution: VesselVisitExecution): Promise<VesselVisitExecution>;

  /**
   * Find vessel visit execution by ID
   */
  findById(id: VesselVisitExecutionId): Promise<VesselVisitExecution | null>;

  /**
   * Find all vessel visit executions with optional filters and pagination
   */
  findAll(filters?: ExecutionFilters, pagination?: Pagination): Promise<VesselVisitExecution[]>;

  /**
   * Update an existing vessel visit execution
   */
  update(execution: VesselVisitExecution): Promise<VesselVisitExecution>;

  /**
   * Count total vessel visit executions matching filters
   */
  count(filters?: ExecutionFilters): Promise<number>;

  /**
   * Find the maximum VVE ID in the database
   * Used for generating new unique IDs
   */
  findMaxId(): Promise<string | null>;

  /**
   * Delete a vessel visit execution by ID
   */
  delete(id: VesselVisitExecutionId): Promise<void>;

  /**
   * Find vessel visit execution by notification ID
   * Used to check if a VVE already exists for a notification
   */
  findByNotificationId(notificationId: string): Promise<VesselVisitExecution | null>;
}
