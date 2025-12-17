/**
 * Vessel Visit Execution Models
 * TypeScript interfaces for VVE data (US 4.1.10)
 */

export interface ExecutedOperationDto {
    operationId: string;
    cargoType: string;
    quantity: number;
    actualDuration: number; // in seconds
    resourcesUsed: string[];
    actualStart: string; // ISO 8601 date string
    actualEnd: string; // ISO 8601 date string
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
    actualArrival: string; // ISO 8601 date string
    actualDeparture: string | null; // ISO 8601 date string
    executedOperations: ExecutedOperationDto[];
    status: ExecutionStatus;
    author: string;
    createdAt: string; // ISO 8601 date string
    updatedAt: string; // ISO 8601 date string
    metrics?: ExecutionMetricsDto;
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
}

/**
 * US 4.1.8 & 4.1.9: Request to update VVE with berth/dock/operations
 */
export interface UpdateVveRequest {
    actualArrival?: string;
    actualDeparture?: string;
    executedOperations?: ExecutedOperationDto[];
    status?: ExecutionStatus;
}

