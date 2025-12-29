/**
 * Operation Plan Validation Service
 * 
 * Validates resource availability and detects conflicts when updating operation plans.
 * Fetches crane and staff availability from C# backend via REST API.
 */

import { ResourceAvailabilityClient, PhysicalResourceDTO, StaffMemberDTO, OperationalWindowDTO } from '../../infrastructure/http/ResourceAvailabilityClient';
import { OperationDTO, ResourceWarningDTO } from '../dtos/OperationPlanDTO';
import logger from '../../shared/logger/logger';

/**
 * Warning codes returned by the validation service
 */
export const WARNING_CODES = {
    CRANE_UNAVAILABLE: 'CRANE_UNAVAILABLE',
    STAFF_UNAVAILABLE: 'STAFF_UNAVAILABLE',
    CRANE_CONFLICT: 'CRANE_CONFLICT',
    STAFF_CONFLICT: 'STAFF_CONFLICT',
    TIME_OVERLAP: 'TIME_OVERLAP',
} as const;

/**
 * Maximum number of warnings to return to prevent memory issues
 */
const MAX_WARNINGS = 50;

/**
 * Day name mapping for operational windows
 */
const DAY_MAP: Record<number, string> = {
    0: 'SUNDAY',
    1: 'MONDAY',
    2: 'TUESDAY',
    3: 'WEDNESDAY',
    4: 'THURSDAY',
    5: 'FRIDAY',
    6: 'SATURDAY',
};

/**
 * Operation Plan Validation Service
 */
export class OperationPlanValidationService {
    private readonly resourceClient: ResourceAvailabilityClient;

    constructor(resourceClient?: ResourceAvailabilityClient) {
        this.resourceClient = resourceClient || new ResourceAvailabilityClient();
    }

    /**
     * Validate operations and return any warnings
     */
    async validateOperations(
        operations: OperationDTO[],
        token?: string
    ): Promise<ResourceWarningDTO[]> {
        const warnings: ResourceWarningDTO[] = [];

        logger.info('Starting operation plan validation', {
            operationCount: operations.length,
        });

        try {
            // Fetch resources from C# backend
            const [cranes, staff] = await Promise.all([
                this.resourceClient.getPhysicalResources(token),
                this.resourceClient.getStaffMembers(token),
            ]);

            logger.info('Resources fetched for validation', {
                craneCount: cranes.length,
                staffCount: staff.length,
            });

            // Build resource lookup maps
            const craneMap = new Map<string, PhysicalResourceDTO>();
            cranes.forEach(c => craneMap.set(c.code, c));

            const staffMap = new Map<string, StaffMemberDTO>();
            staff.forEach(s => staffMap.set(s.mecanographicNumber, s));

            // Only validate availability if we have resource data from C# backend
            // If no resources were fetched, skip availability checks (backend may be unavailable)
            const validateAvailability = cranes.length > 0 || staff.length > 0;

            if (!validateAvailability) {
                logger.warn('No resources fetched from C# backend - skipping availability validation');
            }

            // Validate each operation
            for (const operation of operations) {
                // Validate crane availability (only if we have crane data)
                if (validateAvailability && operation.assignedCrane && craneMap.size > 0) {
                    const craneWarnings = this.validateCraneAvailability(
                        operation,
                        craneMap.get(operation.assignedCrane)
                    );
                    warnings.push(...craneWarnings);
                }

                // Validate staff availability (only if we have staff data)
                if (validateAvailability && operation.assignedStaff && operation.assignedStaff.length > 0 && staffMap.size > 0) {
                    for (const staffId of operation.assignedStaff) {
                        const staffWarnings = this.validateStaffAvailability(
                            operation,
                            staffMap.get(staffId)
                        );
                        warnings.push(...staffWarnings);
                    }
                }
            }

            // Check for crane conflicts (same crane assigned to overlapping operations)
            const craneConflicts = this.detectCraneConflicts(operations);
            warnings.push(...craneConflicts);

            // Check for staff conflicts (same staff assigned to overlapping operations)
            const staffConflicts = this.detectStaffConflicts(operations);
            warnings.push(...staffConflicts);

        } catch (error) {
            logger.error('Error during operation validation', error instanceof Error ? error : undefined);
            // Continue without warnings if we can't reach the C# backend
        }

        // Limit warnings to prevent memory issues
        const limitedWarnings = warnings.slice(0, MAX_WARNINGS);
        if (warnings.length > MAX_WARNINGS) {
            logger.warn('Warning count exceeded limit, truncating', {
                totalWarnings: warnings.length,
                limit: MAX_WARNINGS
            });
        }

        logger.info('Validation completed', { warningCount: limitedWarnings.length });
        return limitedWarnings;
    }

    /**
     * Validate that a crane is available during the operation time
     */
    private validateCraneAvailability(
        operation: OperationDTO,
        crane?: PhysicalResourceDTO
    ): ResourceWarningDTO[] {
        const warnings: ResourceWarningDTO[] = [];

        if (!crane) {
            warnings.push({
                code: WARNING_CODES.CRANE_UNAVAILABLE,
                message: `Crane '${operation.assignedCrane}' not found in the system`,
                resourceId: operation.assignedCrane,
                operationSequence: operation.sequenceNumber,
            });
            return warnings;
        }

        // Check if crane is operational
        if (crane.status !== 'OPERATIONAL' && crane.status !== 'Active') {
            warnings.push({
                code: WARNING_CODES.CRANE_UNAVAILABLE,
                message: `Crane '${crane.code}' is not operational (status: ${crane.status})`,
                resourceId: crane.code,
                operationSequence: operation.sequenceNumber,
            });
        }

        // Check operational windows
        if (!this.isWithinOperationalWindows(operation, crane.operationalWindows)) {
            warnings.push({
                code: WARNING_CODES.CRANE_UNAVAILABLE,
                message: `Crane '${crane.code}' is not available during the operation time (outside working hours)`,
                resourceId: crane.code,
                operationSequence: operation.sequenceNumber,
            });
        }

        return warnings;
    }

    /**
     * Validate that a staff member is available during the operation time
     */
    private validateStaffAvailability(
        operation: OperationDTO,
        staffMember?: StaffMemberDTO
    ): ResourceWarningDTO[] {
        const warnings: ResourceWarningDTO[] = [];

        if (!staffMember) {
            return warnings; // Staff not found, but this may be acceptable
        }

        // Check if staff is active
        if (staffMember.currentStatus !== 'ACTIVE' && staffMember.currentStatus !== 'Active') {
            warnings.push({
                code: WARNING_CODES.STAFF_UNAVAILABLE,
                message: `Staff '${staffMember.name}' (${staffMember.mecanographicNumber}) is not active (status: ${staffMember.currentStatus})`,
                resourceId: staffMember.mecanographicNumber,
                operationSequence: operation.sequenceNumber,
            });
        }

        // Check operational windows
        if (!this.isWithinOperationalWindows(operation, staffMember.operationalWindows)) {
            warnings.push({
                code: WARNING_CODES.STAFF_UNAVAILABLE,
                message: `Staff '${staffMember.name}' is not available during the operation time (outside working hours)`,
                resourceId: staffMember.mecanographicNumber,
                operationSequence: operation.sequenceNumber,
            });
        }

        return warnings;
    }

    /**
     * Check if an operation time falls within operational windows
     */
    private isWithinOperationalWindows(
        operation: OperationDTO,
        windows: OperationalWindowDTO[]
    ): boolean {
        if (!windows || windows.length === 0) {
            return true; // No restrictions, assume available
        }

        const startTime = new Date(operation.startTime);
        const endTime = new Date(operation.endTime);

        // Get day of week from operation
        const dayOfWeek = DAY_MAP[startTime.getDay()];

        // Find matching window for this day
        const matchingWindow = windows.find(
            w => w.day.toUpperCase() === dayOfWeek
        );

        if (!matchingWindow) {
            return false; // No window for this day
        }

        // Parse window times
        const [windowStartHour, windowStartMin] = matchingWindow.startTime.split(':').map(Number);
        const [windowEndHour, windowEndMin] = matchingWindow.endTime.split(':').map(Number);

        const opStartHour = startTime.getHours();
        const opStartMin = startTime.getMinutes();
        const opEndHour = endTime.getHours();
        const opEndMin = endTime.getMinutes();

        // Check if operation fits within window
        const opStartInWindow =
            (opStartHour > windowStartHour || (opStartHour === windowStartHour && opStartMin >= windowStartMin));
        const opEndInWindow =
            (opEndHour < windowEndHour || (opEndHour === windowEndHour && opEndMin <= windowEndMin));

        return opStartInWindow && opEndInWindow;
    }

    /**
     * Detect conflicts where the same crane is assigned to overlapping operations
     * Reports summary of conflicts per crane instead of each individual pair
     */
    private detectCraneConflicts(operations: OperationDTO[]): ResourceWarningDTO[] {
        const warnings: ResourceWarningDTO[] = [];

        // Group operations by crane
        const craneOperations = new Map<string, OperationDTO[]>();
        for (const op of operations) {
            if (op.assignedCrane) {
                const ops = craneOperations.get(op.assignedCrane) || [];
                ops.push(op);
                craneOperations.set(op.assignedCrane, ops);
            }
        }

        // Check for overlaps within each crane - report summary with details
        for (const [craneId, ops] of craneOperations) {
            if (ops.length <= 1) continue;

            // Sort by start time
            ops.sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

            // Find overlapping operations and collect their details
            const overlappingOps: { sequenceNumber: number; containerIso: string; startTime: string; endTime: string }[] = [];
            const addedSequences = new Set<number>();

            for (let i = 0; i < ops.length - 1 && overlappingOps.length < 5; i++) {
                if (this.operationsOverlap(ops[i], ops[i + 1])) {
                    // Add first operation if not already added
                    if (!addedSequences.has(ops[i].sequenceNumber)) {
                        overlappingOps.push({
                            sequenceNumber: ops[i].sequenceNumber,
                            containerIso: ops[i].containerIso,
                            startTime: ops[i].startTime,
                            endTime: ops[i].endTime
                        });
                        addedSequences.add(ops[i].sequenceNumber);
                    }
                    // Add second operation
                    if (!addedSequences.has(ops[i + 1].sequenceNumber)) {
                        overlappingOps.push({
                            sequenceNumber: ops[i + 1].sequenceNumber,
                            containerIso: ops[i + 1].containerIso,
                            startTime: ops[i + 1].startTime,
                            endTime: ops[i + 1].endTime
                        });
                        addedSequences.add(ops[i + 1].sequenceNumber);
                    }
                }
            }

            if (overlappingOps.length > 0 && warnings.length < MAX_WARNINGS) {
                warnings.push({
                    code: WARNING_CODES.CRANE_CONFLICT,
                    message: `Crane '${craneId}' has ${overlappingOps.length} overlapping operation(s) scheduled`,
                    resourceId: craneId,
                    operationSequence: ops[0].sequenceNumber,
                    overlappingOperations: overlappingOps
                });
            }
        }

        return warnings;
    }

    /**
     * Detect conflicts where the same staff is assigned to overlapping operations
     * Reports summary of conflicts per staff instead of each individual pair
     */
    private detectStaffConflicts(operations: OperationDTO[]): ResourceWarningDTO[] {
        const warnings: ResourceWarningDTO[] = [];

        // Group operations by staff member
        const staffOperations = new Map<string, OperationDTO[]>();
        for (const op of operations) {
            if (op.assignedStaff) {
                for (const staffId of op.assignedStaff) {
                    const ops = staffOperations.get(staffId) || [];
                    ops.push(op);
                    staffOperations.set(staffId, ops);
                }
            }
        }

        // Check for overlaps within each staff member - report summary with details
        for (const [staffId, ops] of staffOperations) {
            if (ops.length <= 1) continue;

            // Sort by start time
            ops.sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

            // Find overlapping operations and collect their details
            const overlappingOps: { sequenceNumber: number; containerIso: string; startTime: string; endTime: string }[] = [];
            const addedSequences = new Set<number>();

            for (let i = 0; i < ops.length - 1 && overlappingOps.length < 5; i++) {
                if (this.operationsOverlap(ops[i], ops[i + 1])) {
                    // Add first operation if not already added
                    if (!addedSequences.has(ops[i].sequenceNumber)) {
                        overlappingOps.push({
                            sequenceNumber: ops[i].sequenceNumber,
                            containerIso: ops[i].containerIso,
                            startTime: ops[i].startTime,
                            endTime: ops[i].endTime
                        });
                        addedSequences.add(ops[i].sequenceNumber);
                    }
                    // Add second operation
                    if (!addedSequences.has(ops[i + 1].sequenceNumber)) {
                        overlappingOps.push({
                            sequenceNumber: ops[i + 1].sequenceNumber,
                            containerIso: ops[i + 1].containerIso,
                            startTime: ops[i + 1].startTime,
                            endTime: ops[i + 1].endTime
                        });
                        addedSequences.add(ops[i + 1].sequenceNumber);
                    }
                }
            }

            if (overlappingOps.length > 0 && warnings.length < MAX_WARNINGS) {
                warnings.push({
                    code: WARNING_CODES.STAFF_CONFLICT,
                    message: `Staff '${staffId}' has ${overlappingOps.length} overlapping operation(s) scheduled`,
                    resourceId: staffId,
                    operationSequence: ops[0].sequenceNumber,
                    overlappingOperations: overlappingOps
                });
            }
        }

        return warnings;
    }

    /**
     * Check if two operations overlap in time
     */
    private operationsOverlap(op1: OperationDTO, op2: OperationDTO): boolean {
        const start1 = new Date(op1.startTime);
        const end1 = new Date(op1.endTime);
        const start2 = new Date(op2.startTime);
        const end2 = new Date(op2.endTime);

        // Operations overlap if one starts before the other ends
        return start1 < end2 && start2 < end1;
    }
}
