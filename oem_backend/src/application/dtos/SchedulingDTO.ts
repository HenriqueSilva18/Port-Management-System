/**
 * Data Transfer Objects for Scheduling Operations
 * Used for API communication and data transfer between layers
 */

import { AlgorithmType } from '../../domain/entities/ScheduledOperationPlan';
import { ResourceType } from '../../domain/value-objects/ResourceAssignment';

/**
 * Request DTO for generating an operation plan
 */
export interface GeneratePlanRequestDTO {
    targetDate: string;  // ISO 8601 date string (YYYY-MM-DD)
    algorithmType: AlgorithmType;
    authorId: string;
    authorEmail: string;
    authorName: string;
}

/**
 * Resource assignment in the response
 */
export interface ResourceAssignmentDTO {
    resourceId: string;
    resourceType: ResourceType;
    resourceName: string;
    assignedFrom: string;  // ISO 8601 date string
    assignedTo: string;    // ISO 8601 date string
    quantity: number;
    operationId: string;
}

/**
 * VVN summary in the response
 */
export interface VvnSummaryDTO {
    vvnId: string;
    vesselId: string;
    vesselName: string;
    estimatedArrival: string;   // ISO 8601 date string
    estimatedDeparture: string; // ISO 8601 date string
    berthId: string;
}

/**
 * Planned operation in the response
 */
export interface ScheduledPlannedOperationDTO {
    operationId: string;
    cargoType: string;
    quantity: number;
    estimatedDuration: number;
    assignedResources: string[];
    scheduledStart: string;  // ISO 8601 date string
    scheduledEnd: string;    // ISO 8601 date string
}

/**
 * Plan metadata in the response
 */
export interface PlanMetadataDTO {
    creationDate: string;  // ISO 8601 date string
    author: string;
    authorId: string;
    authorEmail: string;
    algorithmUsed: AlgorithmType;
}

/**
 * Response DTO for generated operation plan (preview)
 */
export interface GeneratePlanResponseDTO {
    id: string;
    targetDate: string;  // ISO 8601 date string
    vvnCount: number;
    vvnSummaries: VvnSummaryDTO[];
    plannedOperations: ScheduledPlannedOperationDTO[];
    resourceAssignments: ResourceAssignmentDTO[];
    metadata: PlanMetadataDTO;
    warnings: string[];
}

/**
 * Request DTO for saving an operation plan
 */
export interface SavePlanRequestDTO {
    plan: GeneratePlanResponseDTO;
}

/**
 * Response DTO for save operation
 */
export interface SavePlanResponseDTO {
    success: boolean;
    savedPlanId: string;
    message: string;
    savedAt: string;  // ISO 8601 date string
}

/**
 * Error response DTO
 */
export interface SchedulingErrorDTO {
    code: string;
    message: string;
    details?: string[];
}
