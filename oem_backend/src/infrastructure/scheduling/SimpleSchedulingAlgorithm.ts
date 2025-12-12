/**
 * Simple Scheduling Algorithm
 * 
 * A basic FIFO-based scheduling algorithm that schedules VVNs
 * in order of their estimated arrival time.
 * 
 * Implements the ISchedulingAlgorithm interface (Strategy Pattern).
 */

import {
    ISchedulingAlgorithm,
    SchedulingResult,
    AvailableResource
} from '../../domain/services/ISchedulingAlgorithm';
import { VesselVisitNotification, CargoOperation } from '../../domain/entities/VesselVisitNotification';
import { ResourceAssignment, ResourceType } from '../../domain/value-objects/ResourceAssignment';
import { PlannedOperation } from '../../domain/entities/OperationPlan';
import { AlgorithmType } from '../../domain/entities/ScheduledOperationPlan';
import { v4 as uuidv4 } from 'uuid';

/**
 * Simple Scheduling Algorithm Implementation
 * 
 * Scheduling strategy:
 * 1. Sort VVNs by estimated arrival time (FIFO)
 * 2. For each VVN, schedule cargo operations sequentially
 * 3. Assign available resources to each operation
 * 4. Calculate time windows based on estimated durations
 */
export class SimpleSchedulingAlgorithm implements ISchedulingAlgorithm {
    readonly algorithmType: AlgorithmType = 'simple';

    /**
     * Execute the scheduling algorithm
     */
    async schedule(
        vvns: VesselVisitNotification[],
        availableResources: AvailableResource[],
        token?: string
    ): Promise<SchedulingResult> {
        const plannedOperations: PlannedOperation[] = [];
        const resourceAssignments: ResourceAssignment[] = [];
        const unscheduledVvns: string[] = [];
        const warnings: string[] = [];

        // Handle empty input
        if (vvns.length === 0) {
            warnings.push('No VVNs provided for scheduling');
            return { plannedOperations, resourceAssignments, unscheduledVvns, warnings };
        }

        // Sort VVNs by estimated arrival (FIFO)
        const sortedVvns = [...vvns].sort((a, b) =>
            a.getEstimatedArrival().getTime() - b.getEstimatedArrival().getTime()
        );

        // Group resources by type for easier assignment
        const resourcesByType = this.groupResourcesByType(availableResources);

        // Track resource availability
        const resourceSchedule = new Map<string, Array<{ from: Date; to: Date }>>();

        // Schedule each VVN
        for (const vvn of sortedVvns) {
            try {
                const { operations, assignments } = this.scheduleVvn(
                    vvn,
                    resourcesByType,
                    resourceSchedule
                );

                plannedOperations.push(...operations);
                resourceAssignments.push(...assignments);
            } catch (error) {
                unscheduledVvns.push(vvn.getId());
                warnings.push(`Could not schedule VVN ${vvn.getId()}: ${(error as Error).message}`);
            }
        }

        // Add summary warning if some VVNs couldn't be scheduled
        if (unscheduledVvns.length > 0) {
            warnings.push(`${unscheduledVvns.length} VVN(s) could not be fully scheduled due to resource constraints`);
        }

        return { plannedOperations, resourceAssignments, unscheduledVvns, warnings };
    }

    /**
     * Group resources by type for easier lookup
     */
    private groupResourcesByType(resources: AvailableResource[]): Map<ResourceType, AvailableResource[]> {
        const grouped = new Map<ResourceType, AvailableResource[]>();

        for (const resource of resources) {
            const type = resource.type as ResourceType;
            if (!grouped.has(type)) {
                grouped.set(type, []);
            }
            grouped.get(type)!.push(resource);
        }

        return grouped;
    }

    /**
     * Schedule a single VVN's cargo operations
     */
    private scheduleVvn(
        vvn: VesselVisitNotification,
        resourcesByType: Map<ResourceType, AvailableResource[]>,
        resourceSchedule: Map<string, Array<{ from: Date; to: Date }>>
    ): { operations: PlannedOperation[]; assignments: ResourceAssignment[] } {
        const operations: PlannedOperation[] = [];
        const assignments: ResourceAssignment[] = [];

        const cargoOperations = vvn.getCargoOperations();
        let currentTime = vvn.getEstimatedArrival();

        for (const cargoOp of cargoOperations) {
            // Calculate operation time window
            const operationStart = new Date(currentTime);
            const operationEnd = new Date(currentTime.getTime() + cargoOp.estimatedDuration * 1000);

            // Generate operation ID
            const operationId = `OP-${vvn.getId()}-${cargoOp.operationId || uuidv4().substring(0, 8)}`;

            // Assign resources for this operation
            const assignedResourceIds: string[] = [];
            const operationAssignments = this.assignResources(
                operationId,
                cargoOp,
                operationStart,
                operationEnd,
                resourcesByType,
                resourceSchedule
            );

            for (const assignment of operationAssignments) {
                assignments.push(assignment);
                assignedResourceIds.push(assignment.getResourceId());
            }

            // Create planned operation
            const plannedOp: PlannedOperation = {
                operationId,
                cargoType: cargoOp.cargoType,
                quantity: cargoOp.quantity,
                estimatedDuration: cargoOp.estimatedDuration,
                assignedResources: assignedResourceIds,
                scheduledStart: operationStart,
                scheduledEnd: operationEnd
            };

            operations.push(plannedOp);

            // Move time forward for next operation
            currentTime = operationEnd;
        }

        return { operations, assignments };
    }

    /**
     * Assign resources to an operation
     */
    private assignResources(
        operationId: string,
        cargoOp: CargoOperation,
        start: Date,
        end: Date,
        resourcesByType: Map<ResourceType, AvailableResource[]>,
        resourceSchedule: Map<string, Array<{ from: Date; to: Date }>>
    ): ResourceAssignment[] {
        const assignments: ResourceAssignment[] = [];

        // Determine required resource types based on cargo operation
        const requiredResources = this.determineRequiredResources(cargoOp);

        for (const { type, quantity } of requiredResources) {
            const availableOfType = resourcesByType.get(type) || [];
            let assignedCount = 0;

            for (const resource of availableOfType) {
                if (assignedCount >= quantity) break;

                // Check if resource is available during this time
                if (this.isResourceAvailable(resource, start, end, resourceSchedule)) {
                    // Create assignment
                    const assignment = new ResourceAssignment({
                        resourceId: resource.id,
                        resourceType: type,
                        resourceName: resource.name,
                        assignedFrom: start,
                        assignedTo: end,
                        quantity: 1,
                        operationId
                    });

                    assignments.push(assignment);
                    assignedCount++;

                    // Update resource schedule
                    this.updateResourceSchedule(resource.id, start, end, resourceSchedule);
                }
            }
        }

        return assignments;
    }

    /**
     * Determine which resources are required for a cargo operation
     */
    private determineRequiredResources(cargoOp: CargoOperation): Array<{ type: ResourceType; quantity: number }> {
        const required: Array<{ type: ResourceType; quantity: number }> = [];

        // Basic resource requirements based on operation type
        if (cargoOp.operationType === 'LOAD' || cargoOp.operationType === 'UNLOAD') {
            // Always need a crane for cargo operations
            required.push({ type: 'CRANE', quantity: 1 });

            // Need worker teams based on quantity
            const workerTeams = Math.ceil(cargoOp.quantity / 1000); // 1 team per 1000 units
            required.push({ type: 'WORKER_TEAM', quantity: Math.min(workerTeams, 2) });
        }

        return required;
    }

    /**
     * Check if a resource is available during a time period
     */
    private isResourceAvailable(
        resource: AvailableResource,
        from: Date,
        to: Date,
        resourceSchedule: Map<string, Array<{ from: Date; to: Date }>>
    ): boolean {
        // Check if within resource's available time
        if (from < resource.availableFrom || to > resource.availableTo) {
            return false;
        }

        // Check for conflicts with existing assignments
        const existingAssignments = resourceSchedule.get(resource.id) || [];

        for (const assignment of existingAssignments) {
            // Check for overlap
            if (from < assignment.to && to > assignment.from) {
                return false;
            }
        }

        return true;
    }

    /**
     * Update the resource schedule with a new assignment
     */
    private updateResourceSchedule(
        resourceId: string,
        from: Date,
        to: Date,
        resourceSchedule: Map<string, Array<{ from: Date; to: Date }>>
    ): void {
        if (!resourceSchedule.has(resourceId)) {
            resourceSchedule.set(resourceId, []);
        }

        resourceSchedule.get(resourceId)!.push({ from, to });
    }
}
