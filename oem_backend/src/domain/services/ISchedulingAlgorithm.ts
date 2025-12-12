import { VesselVisitNotification } from '../entities/VesselVisitNotification';
import { ResourceAssignment } from '../value-objects/ResourceAssignment';
import { PlannedOperation } from '../entities/OperationPlan';
import { AlgorithmType } from '../entities/ScheduledOperationPlan';

/**
 * Resource available for scheduling
 */
export interface AvailableResource {
    id: string;
    type: 'CRANE' | 'TUGBOAT' | 'PILOT' | 'WORKER_TEAM';
    name: string;
    capacity: number;
    availableFrom: Date;
    availableTo: Date;
}

/**
 * Result of the scheduling algorithm
 */
export interface SchedulingResult {
    plannedOperations: PlannedOperation[];
    resourceAssignments: ResourceAssignment[];
    unscheduledVvns: string[]; // IDs of VVNs that couldn't be scheduled
    warnings: string[];
}

/**
 * Scheduling Algorithm Interface (Strategy Pattern)
 * 
 * This interface defines the contract for scheduling algorithms.
 * Implementations can provide different scheduling strategies
 * (e.g., simple FIFO, optimal with optimization, etc.)
 * 
 * @interface ISchedulingAlgorithm
 */
export interface ISchedulingAlgorithm {
    /**
     * The type identifier for this algorithm
     */
    readonly algorithmType: AlgorithmType;

    /**
     * Execute the scheduling algorithm
     * 
     * @param vvns - Vessel Visit Notifications to be scheduled
     * @param availableResources - Resources available for assignment
     * @returns SchedulingResult containing planned operations and resource assignments
     */
    schedule(
        vvns: VesselVisitNotification[],
        availableResources: AvailableResource[],
        token?: string
    ): Promise<SchedulingResult>;
}

/**
 * Symbol for dependency injection
 */
export const SCHEDULING_ALGORITHM_TOKEN = Symbol.for('ISchedulingAlgorithm');
