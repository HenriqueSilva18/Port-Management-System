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
 * Vessel info DTO for search/filtering (US 4.1.3)
 */
export interface VesselInfoDTO {
  imo: string;
  name: string;
  assignedDock?: string;
}

/**
 * DTO for creating a new operation plan
 */
export interface CreateOperationPlanDTO {
  notificationId: string;
  vesselInfo?: VesselInfoDTO;  // Optional - for search/filtering
  operations: OperationDTO[];
  delay?: number;  // Delay in minutes for this vessel
  metadata: {
    author: string;
    authorId: string;
    authorEmail: string;
    algorithmUsed: string;
  };
}

/**
 * DTO for updating an operation plan
 * Includes mandatory audit fields for tracking changes
 */
export interface UpdateOperationPlanDTO {
  operations?: OperationDTO[];
  status?: OperationStatusDTO;  // Optional - update main plan status
  reasonForChange: string;  // Mandatory - reason for the manual update
  authorId: string;         // ID of the user making the change
  authorEmail: string;      // Email of the user making the change
}

/**
 * Resource warning DTO for validation conflicts
 */
export interface ResourceWarningDTO {
  code: string;              // Warning code (e.g., 'CRANE_UNAVAILABLE')
  message: string;           // Human-readable message
  resourceId?: string;       // ID of the resource with the conflict
  operationSequence?: number; // Sequence number of affected operation
  overlappingOperations?: {  // Details of overlapping operations (for conflict warnings)
    sequenceNumber: number;
    containerIso: string;
    startTime: string;
    endTime: string;
  }[];
}

/**
 * Response DTO for operation plan updates
 * Includes the updated plan and any validation warnings
 */
export interface UpdateOperationPlanResponseDTO {
  plan: OperationPlanDTO;
  warnings: ResourceWarningDTO[];
  auditInfo: {
    changeDate: string;      // ISO 8601 timestamp
    authorId: string;
    reasonForChange: string;
  };
}


/**
 * Complete operation plan DTO (response)
 */
export interface OperationPlanDTO {
  id: string;
  notificationId: string;
  vesselInfo?: VesselInfoDTO;  // Optional - for search/filtering (US 4.1.3)
  operations: OperationDTO[];
  delay?: number;  // Delay in minutes for this vessel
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

  // Vessel filters (NEW - US 4.1.3)
  vesselName?: string;    // Partial match on vessel name
  vesselIMO?: string;     // Exact match on vessel IMO

  // Resource filter (NEW - US 4.1.3)
  assignedResources?: string; // Comma-separated resource IDs (RESxxxxxxx or ABCxxxxxxx)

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
