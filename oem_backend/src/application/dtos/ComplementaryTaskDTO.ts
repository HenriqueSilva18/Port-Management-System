/**
 * Data Transfer Objects for Complementary Task
 * Used for API communication and data transfer between layers
 */

/**
 * Task status enum DTO
 */
export enum TaskStatusDTO {
  PENDING = 'PENDING',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED'
}

/**
 * DTO for creating a new complementary task
 */
export interface CreateComplementaryTaskDTO {
  id: string; // CTASK0000001 format
  vesselVisitExecutionId: string;
  categoryId: string;
  description: string;
  duration: number; // in seconds
  resourcesUsed?: string[];
  status?: TaskStatusDTO;
  observations?: string;
}

/**
 * DTO for updating a complementary task
 */
export interface UpdateComplementaryTaskDTO {
  description?: string;
  duration?: number; // in seconds
  resourcesUsed?: string[];
  status?: TaskStatusDTO;
  observations?: string;
}

/**
 * Complete complementary task DTO (response)
 */
export interface ComplementaryTaskDTO {
  id: string;
  vesselVisitExecutionId: string;
  categoryId: string;
  description: string;
  duration: number; // in seconds
  resourcesUsed: string[];
  status: TaskStatusDTO;
  observations: string;
  createdAt: string; // ISO 8601 date string
  updatedAt: string; // ISO 8601 date string
}

/**
 * Filters for listing complementary tasks
 */
export interface ComplementaryTaskFilters {
  vesselVisitExecutionId?: string;
  categoryId?: string;
  status?: TaskStatusDTO;
  createdAfter?: string; // ISO 8601 date string
  createdBefore?: string; // ISO 8601 date string
}

/**
 * Paginated response
 */
export interface PaginatedComplementaryTasksDTO {
  data: ComplementaryTaskDTO[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

/**
 * Task efficiency impact DTO
 */
export interface TaskEfficiencyImpactDTO {
  categoryId: string;
  categoryName: string;
  totalTasks: number;
  totalDuration: number; // in seconds
  averageDuration: number; // in seconds
  completionRate: number; // percentage (0-100)
  impactOnOperations: string; // description of impact
}

/**
 * Efficiency impact response DTO
 */
export interface EfficiencyImpactDTO {
  timeRange: {
    start: string; // ISO 8601 date string
    end: string; // ISO 8601 date string
  };
  impacts: TaskEfficiencyImpactDTO[];
  totalTasksDuration: number; // in seconds
  totalOperationsDuration: number; // in seconds
  efficiencyRatio: number; // percentage (0-100)
}
