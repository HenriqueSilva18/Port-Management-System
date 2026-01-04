/**
 * Vessel Visit Execution Models
 * TypeScript interfaces for VVE data (US 4.1.10)
 */

/**
 * Executed operation status (US 4.1.9)
 * Now matches operation plan statuses: TO_START_NO_DELAY, TO_START_DELAYED, STARTED, COMPLETE
 */
export type ExecutedOperationStatus = 'TO_START_NO_DELAY' | 'TO_START_DELAYED' | 'STARTED' | 'COMPLETE' | 'COMPLETED' | 'DELAYED';

export interface ExecutedOperationDto {
    operationId: string;
    cargoType: string;
    quantity: number;
    actualDuration: number; // in seconds
    resourcesUsed: string[];
    actualStart: string; // ISO 8601 date string
    actualEnd: string; // ISO 8601 date string
    status?: ExecutedOperationStatus; // NEW: Operation execution status
    plannedOperationSequence?: number; // NEW: Link to planned operation
    operationType?: 'LOADING' | 'UNLOADING'; // NEW: Link to planned operation
}

export enum ExecutionStatus {
    IN_PROGRESS = 'IN_PROGRESS',
    COMPLETED = 'COMPLETED',
    CANCELLED = 'CANCELLED'
}

export interface ExecutionMetricsDto {
    turnaroundTime: number | null; // in seconds
    berthOccupancyTime: number | null; // in seconds
    arrivalDelay: number | null; // in seconds
    departureDelay: number | null; // in seconds
    operationDelays: number | null; // in seconds
    totalOperationTime: number; // in seconds
}

export interface VesselVisitExecutionDto {
    id: string;
    notificationId?: string; // Associated Notification ID
    vesselId: string;
    operationPlanId: string | null;
    actualArrival: string; // ISO 8601 date string (also used as berth time)
    actualUnberth: string | null; // ISO 8601 date string
    actualDeparture: string | null; // ISO 8601 date string
    actualDockId: string | null; // Actual dock used (US 4.1.8)
    dockDiscrepancyWarning?: string; // Warning if dock differs from planned
    plannedDockId?: string; // Planned dock ID (when there's a discrepancy)
    executedOperations: ExecutedOperationDto[];
    status: ExecutionStatus;
    author: string;
    createdAt: string; // ISO 8601 date string
    updatedAt: string; // ISO 8601 date string
    metrics?: ExecutionMetricsDto;

    // Delay fields (vve-delay-display feature - Requirement 3.3)
    arrivalDelay?: number | null;      // in minutes (positive = late, negative = early)
    departureDelay?: number | null;    // in minutes (positive = late, negative = early)
    totalDelay?: number | null;        // in minutes (arrivalDelay + departureDelay)
    expectedArrival?: string | null;   // ISO 8601 date string from notification
    expectedDeparture?: string | null; // ISO 8601 date string from notification
}

export interface VveFilters {
    vesselId?: string;
    operationPlanId?: string;
    status?: ExecutionStatus;
    arrivalAfter?: string; // ISO 8601 date string
    arrivalBefore?: string; // ISO 8601 date string
}

export interface VveListResponse {
    data: VesselVisitExecutionDto[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}

/**
 * US 4.1.7: Request to create a new VVE when vessel arrives
 */
export interface CreateVveRequest {
    notificationId: string; // Required
    vesselId: string;
    operationPlanId?: string;
    actualArrival: string; // ISO 8601 date string
    actualDeparture?: string; // ISO 8601 date string
    executedOperations?: ExecutedOperationDto[];
    status?: ExecutionStatus;
    // Delay fields
    arrivalDelay?: number | null;
    departureDelay?: number | null;
    totalDelay?: number | null;
    expectedArrival?: string;
    expectedDeparture?: string;
}

/**
 * US 4.1.8 & 4.1.9: Request to update VVE with berth/dock/operations
 */
export interface UpdateVveRequest {
    actualArrival?: string;
    actualDeparture?: string;
    actualDockId?: string;
    executedOperations?: ExecutedOperationDto[];
    status?: ExecutionStatus;
    // Delay fields
    arrivalDelay?: number | null;
    departureDelay?: number | null;
    totalDelay?: number | null;
    expectedArrival?: string | null;
    expectedDeparture?: string | null;
}

/**
 * US 4.1.9: Request to update executed operations with operator tracking
 */
export interface UpdateExecutedOperationsRequest {
    executedOperations: ExecutedOperationDto[];
    operatorId: string;
    operatorEmail: string;
}

/**
 * US 4.1.8: Request to record berth time (arrival) and dock
 */
export interface RecordBerthRequest {
    arrivalTime: string; // ISO 8601 date string (used as berth time)
    dockId: string;
}

/**
 * Dock discrepancy information in update logs
 */
export interface DockDiscrepancyDto {
    plannedDockId: string;
    actualDockId: string;
    warning: string;
}

/**
 * Request to complete a VVE
 */
export interface CompleteVveRequest {
    unberthTime: string; // ISO 8601 date string
    departureTime: string; // ISO 8601 date string
}

/**
 * VVE Update Log DTO (US 4.1.8)
 */
export interface VveUpdateLogDto {
    id: string;
    vveId: string;
    updateType: 'BERTH_DOCK' | 'ARRIVAL' | 'DEPARTURE' | 'OPERATIONS' | 'STATUS';
    previousValues: Record<string, any>;
    newValues: Record<string, any>;
    dockDiscrepancy?: DockDiscrepancyDto;
    author: string;
    timestamp: string; // ISO 8601 date string
}

/**
 * Operation deviation details for comparison
 */
export interface OperationDeviationDto {
    operationId: string;
    durationDeviation: number;  // in seconds (positive = longer than planned)
    quantityDeviation: number;
    startDeviation: number;     // in seconds (positive = started late)
}

/**
 * Comparison result between planned and executed operations
 */
export interface ComparisonResultDto {
    arrivalDeviation: number;           // in seconds (positive = late, negative = early)
    departureDeviation: number | null;  // in seconds (null if not departed yet)
    operationDeviations: OperationDeviationDto[];
    totalDurationDeviation: number;     // in seconds
}
