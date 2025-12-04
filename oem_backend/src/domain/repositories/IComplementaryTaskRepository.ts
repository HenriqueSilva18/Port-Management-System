import { ComplementaryTask, TaskStatus } from '../entities/ComplementaryTask';
import { VesselVisitExecutionId } from '../value-objects/VesselVisitExecutionId';
import { DateTimeRange } from '../value-objects/DateTimeRange';

/**
 * Filters for querying complementary tasks
 */
export interface TaskFilters {
  vesselVisitExecutionId?: VesselVisitExecutionId;
  categoryId?: string;
  status?: TaskStatus;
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
 * Statistics about task efficiency impact
 */
export interface TaskEfficiencyStatistics {
  categoryId: string;
  categoryName: string;
  totalTasks: number;
  totalDuration: number; // in seconds
  averageDuration: number; // in seconds
  completionRate: number; // percentage
}

/**
 * Repository interface for Complementary Tasks
 * Defines contract for persistence operations
 * Implementation will be in infrastructure layer
 */
export interface IComplementaryTaskRepository {
  /**
   * Save a new complementary task
   */
  save(task: ComplementaryTask): Promise<ComplementaryTask>;

  /**
   * Find complementary task by ID
   */
  findById(id: string): Promise<ComplementaryTask | null>;

  /**
   * Find all complementary tasks with optional filters and pagination
   */
  findAll(filters?: TaskFilters, pagination?: Pagination): Promise<ComplementaryTask[]>;

  /**
   * Update an existing complementary task
   */
  update(task: ComplementaryTask): Promise<ComplementaryTask>;

  /**
   * Count total complementary tasks matching filters
   */
  count(filters?: TaskFilters): Promise<number>;

  /**
   * Get statistics about task efficiency impact within a time range
   */
  getEfficiencyImpact(timeRange: DateTimeRange): Promise<TaskEfficiencyStatistics[]>;
}
