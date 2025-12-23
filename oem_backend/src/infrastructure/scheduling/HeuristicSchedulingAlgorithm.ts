/**
 * Heuristic (DSPT) Scheduling Algorithm
 * 
 * A heuristic scheduling algorithm using Dynamic Shortest Processing Time (DSPT).
 * Delegates the computation to the IARTI (Prolog) Backend Service.
 * 
 * Implements the ISchedulingAlgorithm interface (Strategy Pattern).
 */

import {
    ISchedulingAlgorithm,
    SchedulingResult,
    AvailableResource
} from '../../domain/services/ISchedulingAlgorithm';
import { VesselVisitNotification } from '../../domain/entities/VesselVisitNotification';
import { ResourceAssignment, ResourceType } from '../../domain/value-objects/ResourceAssignment';
import { PlannedOperation } from '../../domain/entities/OperationPlan';
import { AlgorithmType } from '../../domain/entities/ScheduledOperationPlan';

/**
 * Interface for IARTI API Response
 */
interface IartiScheduleItem {
    vesselIMO: string;
    startTime: number;
    endTime: number;
    assignedCranes: string[];
    assignedStaff: string;
    delay: number;
}

interface IartiApiResponse {
    status: string;
    algorithm: string;
    schedule: IartiScheduleItem[];
    totalDelay: number;
    computationTime: number;
    message?: string;
}

/**
 * Heuristic Scheduling Algorithm Implementation (DSPT-based)
 * 
 * Strategy:
 * 1. Extract target date from input VVNs
 * 2. Call IARTI Backend (rc-dspt endpoint) via HTTP
 * 3. Map IARTI response to OEM Domain Entities
 */
export class HeuristicSchedulingAlgorithm implements ISchedulingAlgorithm {
    readonly algorithmType: AlgorithmType = 'heuristic';
    private readonly iartiApiUrl = 'http://localhost:5050/api/iarti/schedule-rc-dspt';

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

        // 1. Extract Target Date from the first VVN
        const targetDate = vvns[0].getEstimatedArrival();
        const dateString = targetDate.toISOString().split('T')[0]; // YYYY-MM-DD

        try {
            // 2. Call IARTI Backend
            console.log(`[HeuristicSchedulingAlgorithm] Calling IARTI at ${this.iartiApiUrl} for date ${dateString}`);

            const headers: Record<string, string> = {
                'Content-Type': 'application/json'
            };

            if (token) {
                headers['Authorization'] = token;
            }

            const response = await fetch(this.iartiApiUrl, {
                method: 'POST',
                headers,
                body: JSON.stringify({ date: dateString })
            });

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`IARTI API error: ${response.status} ${response.statusText} - ${errorText}`);
            }

            const data = await response.json() as IartiApiResponse;

            if (data.status !== 'ok' || !Array.isArray(data.schedule)) {
                throw new Error(`Invalid response from IARTI: ${data.message || 'Unknown error'}`);
            }

            // 3. Map response to Domain Entities
            for (const item of data.schedule) {
                // Find matching VVN
                const originalVvn = vvns.find(v => v.getVesselId() === item.vesselIMO);
                if (!originalVvn) {
                    warnings.push(`Received schedule for unknown vessel ${item.vesselIMO}`);
                    continue;
                }

                const opId = `${item.vesselIMO}-DSPT`;

                // Convert minutes to dates (based on target date)
                const baseDate = new Date(dateString + 'T00:00:00.000Z');
                const scheduledStart = new Date(baseDate.getTime() + item.startTime * 60 * 1000);
                const scheduledEnd = new Date(baseDate.getTime() + item.endTime * 60 * 1000);

                let quantity = 0;
                let cargoType = 'CONTAINERS';

                if (originalVvn.getCargoOperations().length > 0) {
                    quantity = originalVvn.getCargoOperations()[0].quantity;
                    cargoType = originalVvn.getCargoOperations()[0].cargoType;
                }

                // Construct PlannedOperation
                const plannedOp: PlannedOperation = {
                    operationId: opId,
                    cargoType: cargoType,
                    quantity: quantity,
                    estimatedDuration: (item.endTime - item.startTime) * 60,
                    assignedResources: [...item.assignedCranes, item.assignedStaff].filter(r => r && r !== 'none'),
                    scheduledStart,
                    scheduledEnd
                };

                plannedOperations.push(plannedOp);

                // Create Resource Assignments - Cranes
                for (const craneId of item.assignedCranes) {
                    if (craneId) {
                        resourceAssignments.push(new ResourceAssignment({
                            resourceId: craneId,
                            resourceType: 'CRANE',
                            resourceName: craneId,
                            assignedFrom: scheduledStart,
                            assignedTo: scheduledEnd,
                            quantity: 1,
                            operationId: opId
                        }));
                    }
                }

                // Staff
                if (item.assignedStaff && item.assignedStaff !== 'none') {
                    resourceAssignments.push(new ResourceAssignment({
                        resourceId: item.assignedStaff,
                        resourceType: 'WORKER_TEAM',
                        resourceName: `Staff ${item.assignedStaff}`,
                        assignedFrom: scheduledStart,
                        assignedTo: scheduledEnd,
                        quantity: 1,
                        operationId: opId
                    }));
                }
            }

            warnings.push(`Heuristic (DSPT) schedule generated by IARTI (Items: ${data.schedule.length}, Total Delay: ${data.totalDelay} min)`);

            // Identify unscheduled VVNs
            const scheduledVesselIds = new Set(data.schedule.map(item => item.vesselIMO));
            for (const vvn of vvns) {
                if (!scheduledVesselIds.has(vvn.getVesselId())) {
                    unscheduledVvns.push(vvn.getId());
                }
            }

            if (unscheduledVvns.length > 0) {
                warnings.push(`${unscheduledVvns.length} vessels could not be scheduled.`);
            }

        } catch (error) {
            console.error('[HeuristicSchedulingAlgorithm] Error:', error);
            warnings.push(`IARTI Heuristic Scheduling Failed: ${(error as Error).message}`);
        }

        return { plannedOperations, resourceAssignments, unscheduledVvns, warnings };
    }
}
