/**
 * Data Transfer Objects for Vessel Visit Execution
 * Used for API communication and data transfer between layers
 */

/**
 * Executed operation status enum (US 4.1.9)
 */
export enum ExecutedOperationStatusDTO {
  STARTED = 'STARTED',
  COMPLETED = 'COMPLETED',
  DELAYED = 'DELAYED',
  CANCELLED = 'CANCELLED'
}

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
  status?: ExecutedOperationStatusDTO; // NEW: Operation execution status
  plannedOperationSequence?: number; // NEW: Link to planned operation
  operationType?: 'LOADING' | 'UNLOADING'; // NEW: Operation type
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
  notificationId?: string;
  operationPlanId?: string;
  actualArrival: string; // ISO 8601 date string
  actualUnberth?: string; // ISO 8601 date string
  actualDeparture?: string; // ISO 8601 date string
  executedOperations?: ExecutedOperationDTO[];
  status?: ExecutionStatusDTO;
  actualDockId?: string;
  // Delay fields
  arrivalDelay?: number;
  departureDelay?: number;
  totalDelay?: number;
  expectedArrival?: string;
  expectedDeparture?: string;
}

/**
 * DTO for updating a vessel visit execution
 */
export interface UpdateVesselVisitExecutionDTO {
  actualArrival?: string; // ISO 8601 date string
  actualUnberth?: string; // ISO 8601 date string
  actualDeparture?: string; // ISO 8601 date string
  actualDockId?: string; // Actual dock ID
  executedOperations?: ExecutedOperationDTO[];
  status?: ExecutionStatusDTO;
  // Delay fields
  arrivalDelay?: number;
  departureDelay?: number;
  totalDelay?: number;
  expectedArrival?: string;
  expectedDeparture?: string;
}

/**
 * DTO for updating executed operations (US 4.1.9)
 * Includes operator tracking for audit trail
 */
export interface UpdateExecutedOperationsDTO {
  executedOperations: ExecutedOperationDTO[];
  operatorId: string;
  operatorEmail: string;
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
 * DTO for completing a vessel visit execution
 */
export interface CompleteVesselVisitExecutionDTO {
  unberthTime: string; // ISO 8601 date string
  departureTime: string; // ISO 8601 date string
}

/**
 * Execution metrics DTO
 * Performance metrics for vessel visit execution (US 4.1.10)
 */
export interface ExecutionMetricsDTO {
  turnaroundTime: number | null; // in seconds (actualDeparture - actualArrival)
  berthOccupancyTime: number | null; // in seconds (same as turnaround time)
  arrivalDelay: number | null; // in seconds (actualArrival - plannedArrival, requires operation plan)
  departureDelay: number | null; // in seconds (actualDeparture - plannedDeparture, requires operation plan)
  operationDelays: number | null; // in seconds (sum of actual - estimated durations, requires operation plan)
  totalOperationTime: number; // in seconds (sum of all executed operation durations)
}

/**
 * Complete vessel visit execution DTO (response)
 */
export interface VesselVisitExecutionDTO {
  id: string;
  vesselId: string;
  notificationId?: string;
  operationPlanId: string | null;
  actualArrival: string; // ISO 8601 date string (also used as berth time)
  actualUnberth: string | null; // ISO 8601 date string
  actualDeparture: string | null; // ISO 8601 date string
  actualDockId: string | null; // Actual dock used (US 4.1.8)
  executedOperations: ExecutedOperationDTO[];
  status: ExecutionStatusDTO;
  author: string;
  createdAt: string; // ISO 8601 date string
  updatedAt: string; // ISO 8601 date string
  metrics?: ExecutionMetricsDTO; // Optional metrics (calculated on demand)
  // Delay fields
  arrivalDelay: number | null;
  departureDelay: number | null;
  totalDelay: number | null;
  expectedArrival: string | null;
  expectedDeparture: string | null;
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

/**
 * DTO for recording berth time (arrival) and dock (US 4.1.8)
 */
export interface RecordBerthDTO {
  arrivalTime: string; // ISO 8601 date string (used as berth time)
  dockId: string;
}

/**
 * Dock discrepancy DTO
 */
export interface DockDiscrepancyDTO {
  plannedDockId: string;
  actualDockId: string;
  warning: string;
}

/**
 * VVE Update Log DTO (US 4.1.8)
 */
export interface VveUpdateLogDTO {
  id: string;
  vveId: string;
  updateType: string;
  previousValues: Record<string, any>;
  newValues: Record<string, any>;
  dockDiscrepancy?: DockDiscrepancyDTO;
  author: string;
  timestamp: string; // ISO 8601 date string
}
