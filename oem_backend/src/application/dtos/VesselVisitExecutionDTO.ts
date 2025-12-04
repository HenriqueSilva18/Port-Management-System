/**
 * Data Transfer Objects for Vessel Visit Execution
 * Used for API communication and data transfer between layers
 */

/**
 * Executed operation DTO
 */
export interface ExecutedOperationDTO {
  operationId: string;
  cargoType: string;
  quantity: number;
  actualDuration: number; // in seconds
  resourcesUsed: string[];
  actualStart: string; // ISO 8601 date string
  actualEnd: string; // ISO 8601 date string
}

/**
 * Execution status enum
 */
export enum ExecutionStatusDTO {
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED'
}

/**
 * DTO for creating a new vessel visit execution
 */
export interface CreateVesselVisitExecutionDTO {
  vesselId: string;
  operationPlanId?: string;
  actualArrival: string; // ISO 8601 date string
  actualDeparture?: string; // ISO 8601 date string
  executedOperations?: ExecutedOperationDTO[];
  status?: ExecutionStatusDTO;
}

/**
 * DTO for updating a vessel visit execution
 */
export interface UpdateVesselVisitExecutionDTO {
  actualArrival?: string; // ISO 8601 date string
  actualDeparture?: string; // ISO 8601 date string
  executedOperations?: ExecutedOperationDTO[];
  status?: ExecutionStatusDTO;
}

/**
 * DTO for recording arrival
 */
export interface RecordArrivalDTO {
  arrivalTime: string; // ISO 8601 date string
}

/**
 * DTO for recording departure
 */
export interface RecordDepartureDTO {
  departureTime: string; // ISO 8601 date string
}

/**
 * Complete vessel visit execution DTO (response)
 */
export interface VesselVisitExecutionDTO {
  id: string;
  vesselId: string;
  operationPlanId: string | null;
  actualArrival: string; // ISO 8601 date string
  actualDeparture: string | null; // ISO 8601 date string
  executedOperations: ExecutedOperationDTO[];
  status: ExecutionStatusDTO;
  createdAt: string; // ISO 8601 date string
  updatedAt: string; // ISO 8601 date string
}

/**
 * Comparison result DTO
 */
export interface ComparisonResultDTO {
  arrivalDeviation: number; // in seconds (positive = late, negative = early)
  departureDeviation: number | null; // in seconds (null if not departed yet)
  operationDeviations: Array<{
    operationId: string;
    durationDeviation: number; // in seconds
    quantityDeviation: number;
    startDeviation: number; // in seconds
  }>;
  totalDurationDeviation: number; // in seconds
}

/**
 * Filters for listing vessel visit executions
 */
export interface VesselVisitExecutionFilters {
  vesselId?: string;
  operationPlanId?: string;
  status?: ExecutionStatusDTO;
  arrivalAfter?: string; // ISO 8601 date string
  arrivalBefore?: string; // ISO 8601 date string
}

/**
 * Paginated response
 */
export interface PaginatedVesselVisitExecutionsDTO {
  data: VesselVisitExecutionDTO[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
