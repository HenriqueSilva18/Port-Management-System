/**
 * Operation Plan Domain Models
 * For User Story 4.1.2 - Operation Plan Generation
 * Updated to match new backend structure with notificationId and operations
 */

// Algorithm types available for scheduling
export type AlgorithmType = 'automatic' | 'optimal' | 'heuristic' | 'genetic' | 'simple';

// Resource types
export type ResourceType = 'CRANE' | 'TUGBOAT' | 'PILOT' | 'WORKER_TEAM';

// Plan status for display
export type PlanStatus = 'TO_START_NO_DELAY' | 'TO_START_DELAYED' | 'STARTED' | 'COMPLETE' | 'ACTIVE' | 'COMPLETED';

// Operation types (NEW)
export type OperationType = 'LOADING' | 'UNLOADING';

// Operation status (NEW)
export type OperationStatus = 'TO_START_NO_DELAY' | 'TO_START_DELAYED' | 'STARTED' | 'COMPLETE';

/**
 * Operation in an operation plan (NEW - matches backend)
 */
export interface Operation {
    type: OperationType;
    containerIso: string;
    sequenceNumber: number;
    startTime: string;
    endTime: string;
    status: OperationStatus;
    assignedCrane?: string;
    assignedStaff?: string[];
}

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
 * VVN Summary in the plan (kept for scheduling preview)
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
 * Planned Operation (kept for scheduling preview - legacy)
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
    authorEmail: string;
    algorithmUsed: string;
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
 * Generated Plan Response (Preview - from scheduling)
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
 * Vessel information for display and search (US 4.1.3)
 */
export interface VesselInfo {
    imo: string;
    name: string;
    assignedDock?: string;
}

/**
 * Operation Plan for list display (NEW - matches backend)
 */
export interface OperationPlan {
    id: string;
    notificationId: string;           // NEW: 1:1 relationship with notification
    vesselInfo?: VesselInfo;           // NEW: Vessel info for display/search (US 4.1.3)
    operations: Operation[];           // NEW: List of operations
    metadata: PlanMetadata;
    status: PlanStatus;
    delay?: number;                   // Delay in minutes for this vessel (calculated by IARTI)
    targetDate: string;               // Target date for the operation plan
    createdAt: string;
    updatedAt: string;

    // Computed/derived fields for display
    operationsCount?: number;
    loadingCount?: number;
    unloadingCount?: number;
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

/**
 * Request to create an operation plan
 */
export interface CreateOperationPlanRequest {
    notificationId: string;
    operations: Operation[];
    delay?: number;  // Delay in minutes for this vessel
    metadata: {
        author: string;
        authorId: string;
        authorEmail: string;
        algorithmUsed: string;
    };
}

/**
 * Request to update an operation plan (US 4.1.4)
 */
export interface UpdatePlanRequest {
    operations?: Operation[];
    status?: string;  // Optional - update main plan status
    reasonForChange: string;
    authorId: string;
    authorEmail: string;
}

/**
 * Resource conflict warning from backend
 */
export interface ResourceWarning {
    code: string;
    message: string;
    resourceId?: string;
    operationSequence?: number;
    overlappingOperations?: {
        sequenceNumber: number;
        containerIso: string;
        startTime: string;
        endTime: string;
    }[];
}

/**
 * Response from update operation plan (US 4.1.4)
 */
export interface UpdatePlanResponse {
    plan: OperationPlan;
    warnings: ResourceWarning[];
    auditInfo: {
        changeDate: string;
        authorId: string;
        reasonForChange: string;
    };
}

