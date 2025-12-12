/**
 * Data Transfer Objects for Operation Plan
 * Used for API communication and data transfer between layers
 */

/**
 * Planned operation DTO
 */
export interface PlannedOperationDTO {
  operationId: string;
  cargoType: string;
  quantity: number;
  estimatedDuration: number; // in seconds
  assignedResources: string[];
  scheduledStart: string; // ISO 8601 date string
  scheduledEnd: string; // ISO 8601 date string
}

/**
 * DTO for creating a new operation plan
 */
export interface CreateOperationPlanDTO {
  vesselVisitId: string;
  targetDate: string; // ISO 8601 date string
  metadata: {
    creationDate: string;
    author: string;
    authorId: string;
    algorithmUsed: string;
  };
  plannedOperations: PlannedOperationDTO[];
}

/**
 * DTO for updating an operation plan
 */
export interface UpdateOperationPlanDTO {
  vesselVisitId?: string;
  targetDate?: string;
  metadata?: {
    creationDate: string;
    author: string;
    authorId: string;
    algorithmUsed: string;
  };
  plannedOperations?: PlannedOperationDTO[];
}

/**
 * Complete operation plan DTO (response)
 */
export interface OperationPlanDTO {
  id: string;
  vesselVisitId: string;
  targetDate: string;
  metadata: {
    creationDate: string;
    author: string;
    authorId: string;
    algorithmUsed: string;
  };
  vvnCount: number;
  plannedOperations: PlannedOperationDTO[];
  createdAt: string; // ISO 8601 date string
  updatedAt: string; // ISO 8601 date string
}

/**
 * Filters for listing operation plans
 */
export interface OperationPlanFilters {
  vesselVisitId?: string;
  createdAfter?: string; // ISO 8601 date string
  createdBefore?: string; // ISO 8601 date string
}

/**
 * Pagination parameters
 */
export interface Pagination {
  page: number;
  limit: number;
}

/**
 * Paginated response
 */
export interface PaginatedOperationPlansDTO {
  data: OperationPlanDTO[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
