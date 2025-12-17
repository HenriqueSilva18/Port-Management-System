/**
 * Operation Plan Domain Models
 * For User Story 4.1.2 - Operation Plan Generation
 */

// Algorithm types available for scheduling
export type AlgorithmType = 'automatic' | 'optimal' | 'heuristic' | 'genetic';

// Resource types
export type ResourceType = 'CRANE' | 'TUGBOAT' | 'PILOT' | 'WORKER_TEAM';

// Plan status for display
export type PlanStatus = 'DRAFT' | 'SAVED' | 'ACTIVE' | 'COMPLETED';

/**
 * Resource Assignment in an operation plan
 */
export interface ResourceAssignment {
    resourceId: string;
    resourceType: ResourceType;
    resourceName: string;
    assignedFrom: string;
    assignedTo: string;
    quantity: number;
    operationId: string;
}

/**
 * VVN Summary in the plan
 */
export interface VvnSummary {
    vvnId: string;
    vesselId: string;
    vesselName: string;
    estimatedArrival: string;
    estimatedDeparture: string;
    berthId: string;
}

/**
 * Planned Operation
 */
export interface PlannedOperation {
    operationId: string;
    cargoType: string;
    quantity: number;
    estimatedDuration: number;
    assignedResources: string[];
    scheduledStart: string;
    scheduledEnd: string;
}

/**
 * Plan Metadata
 */
export interface PlanMetadata {
    creationDate: string;
    author: string;
    authorId: string;
    algorithmUsed: AlgorithmType;
}

/**
 * Request to generate a plan
 */
export interface GeneratePlanRequest {
    targetDate: string;
    algorithmType: AlgorithmType;
    authorId?: string;
    authorName?: string;
}

/**
 * VVN DTO for missing plans
 */
export interface VvnDto {
    id: string;
    vesselId: string;
    vesselName: string;
    estimatedArrival: string;
    estimatedDeparture: string;
    berthId: string;
    status: string;
}

/**
 * Generated Plan Response (Preview)
 */
export interface GeneratedPlan {
    id: string;
    targetDate: string;
    vvnCount: number;
    vvnSummaries: VvnSummary[];
    plannedOperations: PlannedOperation[];
    resourceAssignments: ResourceAssignment[];
    metadata: PlanMetadata;
    warnings: string[];
}

/**
 * Request to save a plan
 */
export interface SavePlanRequest {
    plan: GeneratedPlan;
}

/**
 * Response after saving a plan
 */
export interface SavePlanResponse {
    success: boolean;
    savedPlanId: string;
    message: string;
    savedAt: string;
}

/**
 * Operation Plan for list display
 */
export interface OperationPlan {
    id: string;
    targetDate: string;
    vvnCount: number;
    // Optional details (present when listing plans after update)
    vvnSummaries?: VvnSummary[];
    plannedOperations?: PlannedOperation[];

    metadata: PlanMetadata;
    status: PlanStatus;

    // Kept for backward compatibility if needed, though plannedOperations.length is preferred
    operationsCount?: number;
    createdAt?: string; // Add createdAt to interface
}

/**
 * Paginated response for plans list
 */
export interface PaginatedPlansResponse {
    data: OperationPlan[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}
