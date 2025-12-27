/**
 * Data Transfer Objects for Operation Plan
 * Used for API communication and data transfer between layers
 */

/**
 * Operation type values
 */
export type OperationTypeDTO = 'LOADING' | 'UNLOADING';

/**
 * Operation status values
 */
export type OperationStatusDTO = 'TO_START_NO_DELAY' | 'TO_START_DELAYED' | 'STARTED' | 'COMPLETE';

/**
 * Operation DTO
 */
export interface OperationDTO {
  type: OperationTypeDTO;
  containerIso: string;
  sequenceNumber: number;
  startTime: string; // ISO 8601 date string
  endTime: string; // ISO 8601 date string
  status: OperationStatusDTO;
  assignedCrane?: string;
  assignedStaff?: string[];
}

/**
 * Plan metadata DTO
 */
export interface PlanMetadataDTO {
  creationDate: string; // ISO 8601 date string
  author: string;
  authorId: string;
  authorEmail: string;
  algorithmUsed: string;
}

/**
 * DTO for creating a new operation plan
 */
export interface CreateOperationPlanDTO {
  notificationId: string;
  operations: OperationDTO[];
  metadata: {
    author: string;
    authorId: string;
    authorEmail: string;
    algorithmUsed: string;
  };
}

/**
 * DTO for updating an operation plan
 */
export interface UpdateOperationPlanDTO {
  operations?: OperationDTO[];
}

/**
 * Complete operation plan DTO (response)
 */
export interface OperationPlanDTO {
  id: string;
  notificationId: string;
  operations: OperationDTO[];
  metadata: PlanMetadataDTO;
  createdAt: string; // ISO 8601 date string
  updatedAt: string; // ISO 8601 date string
}

/**
 * Filters for listing operation plans
 */
export interface OperationPlanFilters {
  notificationId?: string;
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

/**
 * DTO for searching and filtering operation plans
 */
export interface SearchOperationPlansDTO {
  // Date range filters (DD-MM-YYYY format)
  startDate?: string;
  endDate?: string;
  date?: string;

  // Notification filter
  notificationId?: string;

  // Status filters
  statuses?: string; // Comma-separated list of status values

  // Operation type filter
  operationType?: OperationTypeDTO;

  // Sorting options
  sortBy?: 'startTime' | 'createdAt' | 'sequenceNumber';
  sortOrder?: 'asc' | 'desc';

  // Pagination
  page?: number;
  limit?: number;
}

/**
 * Operation plan summary DTO for list views
 */
export interface OperationPlanSummaryDTO {
  id: string;
  notificationId: string;
  operationCount: number;
  loadingCount: number;
  unloadingCount: number;
  completedCount: number;
  startTime: string; // ISO 8601 - earliest operation start
  endTime: string; // ISO 8601 - latest operation end
  isComplete: boolean;
}
