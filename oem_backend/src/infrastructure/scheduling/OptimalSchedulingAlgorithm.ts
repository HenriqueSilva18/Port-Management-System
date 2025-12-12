/**
 * Optimal Scheduling Algorithm
 * 
 * An optimized scheduling algorithm that delegates the computation
 * to the IARTI (Prolog) Backend Service.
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
    notificationId: string;
    manifestId: string;
    operationType: number; // 1 = Unload, 2 = Load
    duration: number; // minutes
    expectedArrival: string; // ISO
    desiredDeparture: string; // ISO
    scheduledStart: string; // ISO
    scheduledEnd: string; // ISO
    preferredDock: string;
    assignedCrane: string;
    assignedStaff: string[];
}

interface IartiApiResponse {
    status: string;
    schedule: IartiScheduleItem[];
    message?: string;
}

/**
 * Optimal Scheduling Algorithm Implementation
 * 
 * Strategy:
 * 1. Extract target date from input VVNs
 * 2. Call IARTI Backend (Prolog module) via HTTP
 * 3. Map IARTI response to OEM Domain Entities
 */
export class OptimalSchedulingAlgorithm implements ISchedulingAlgorithm {
    readonly algorithmType: AlgorithmType = 'optimal';
    private readonly iartiApiUrl = 'http://localhost:5050/api/iarti/schedule-optimal';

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
        // Assuming all VVNs in the batch are for the same "target date" logic used by GeneratePlanUseCase
        const targetDate = vvns[0].getEstimatedArrival();
        const dateString = targetDate.toISOString().split('T')[0]; // YYYY-MM-DD

        try {
            // 2. Call IARTI Backend
            console.log(`[OptimalSchedulingAlgorithm] Calling IARTI at ${this.iartiApiUrl} for date ${dateString}`);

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
                // Format opId as requested: IMO-ManifestID
                const opId = `${item.vesselIMO}-${item.manifestId}`;

                // Map operation type
                // Iarti: 1 = Unload, 2 = Load
                // OEM: cargoType comes from VVN, quantity comes from VVN? 
                // The IARTI output doesn't seem to return cargoType/quantity, only duration.
                // We need to match it back to the input VVN data if we want full details.

                const originalVvn = vvns.find(v => v.getId() === item.notificationId);
                if (!originalVvn) {
                    warnings.push(`Received schedule for unknown VVN ${item.notificationId}`);
                    continue;
                }

                // Find original cargo op if possible
                // IARTI uses manifestId which likely maps to operationId in our domain

                let quantity = 0;
                let cargoType = 'CONTAINERS';

                const matchingOp = originalVvn.getCargoOperations().find(op => op.operationId === item.manifestId);

                if (matchingOp) {
                    quantity = matchingOp.quantity;
                    cargoType = matchingOp.cargoType;
                } else if (originalVvn.getCargoOperations().length > 0) {
                    // Fallback: If manifest ID doesn't match, use the first operation (heuristic)
                    // or accumulate quantities? For now, simple fallback.
                    quantity = originalVvn.getCargoOperations()[0].quantity;
                    cargoType = originalVvn.getCargoOperations()[0].cargoType;
                }

                // Construct PlannedOperation
                const plannedOp: PlannedOperation = {
                    operationId: opId,
                    cargoType: cargoType,
                    quantity: quantity,
                    estimatedDuration: item.duration * 60, // Minutes to seconds
                    assignedResources: [item.assignedCrane, ...item.assignedStaff],
                    scheduledStart: new Date(item.scheduledStart),
                    scheduledEnd: new Date(item.scheduledEnd)
                };

                // Try to enrich with original VVN data
                // In OEM, VVN has cargoOperations. 
                // We could try to match by approximate duration or type?
                // For now, let's keep it simple.

                plannedOperations.push(plannedOp);

                // Create Resource Assignments
                // Crane
                if (item.assignedCrane) {
                    resourceAssignments.push(new ResourceAssignment({
                        resourceId: item.assignedCrane,
                        resourceType: 'CRANE',
                        resourceName: item.assignedCrane, // We don't have the name from IARTI
                        assignedFrom: plannedOp.scheduledStart,
                        assignedTo: plannedOp.scheduledEnd,
                        quantity: 1,
                        operationId: opId
                    }));
                }

                // Staff
                if (item.assignedStaff && Array.isArray(item.assignedStaff)) {
                    for (const staffId of item.assignedStaff) {
                        resourceAssignments.push(new ResourceAssignment({
                            resourceId: staffId.toString(), // Ensure string
                            resourceType: 'WORKER_TEAM', // Assuming worker team
                            resourceName: `Staff ${staffId}`,
                            assignedFrom: plannedOp.scheduledStart,
                            assignedTo: plannedOp.scheduledEnd,
                            quantity: 1,
                            operationId: opId
                        }));
                    }
                }
            }

            warnings.push(`Optimized schedule generated by IARTI (Items: ${data.schedule.length})`);

            // Identify unscheduled VVNs
            const scheduledVvnIds = new Set(data.schedule.map(item => item.notificationId));
            for (const vvn of vvns) {
                if (!scheduledVvnIds.has(vvn.getId())) {
                    unscheduledVvns.push(vvn.getId());
                }
            }

            if (unscheduledVvns.length > 0) {
                warnings.push(`${unscheduledVvns.length} vessels could not be scheduled due to resource constraints.`);
                console.warn('[OptimalSchedulingAlgorithm] Unscheduled VVNs:', unscheduledVvns);
            }

        } catch (error) {
            console.error('[OptimalSchedulingAlgorithm] Error:', error);
            warnings.push(`IARTI Scheduling Failed: ${(error as Error).message}`);
            // Fallback: return empty or throw? 
            // Returning empty allows the system to continue but shows 0 operations.
        }

        return { plannedOperations, resourceAssignments, unscheduledVvns, warnings };
    }
}
