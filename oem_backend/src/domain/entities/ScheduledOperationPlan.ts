import { ValidationError } from '../../shared/errors';
import { ResourceAssignment } from '../value-objects/ResourceAssignment';
import { PlannedOperation } from './OperationPlan';

/**
 * Algorithm types available for scheduling
 */
export type AlgorithmType = 'simple' | 'optimal' | 'heuristic' | 'genetic';

/**
 * Metadata for a scheduled operation plan
 */
export interface ScheduledPlanMetadata {
    creationDate: Date;
    author: string;
    authorId: string;
    algorithmUsed: AlgorithmType;
}

/**
 * VVN summary for the scheduled plan
 */
export interface VvnSummary {
    vvnId: string;
    vesselId: string;
    vesselName: string;
    estimatedArrival: Date;
    estimatedDeparture: Date;
    berthId: string;
}

/**
 * Scheduled Operation Plan Entity
 * Represents a generated operation plan with scheduling metadata
 * This is the preview/generated plan before being saved
 * Domain entity - framework independent
 */
export class ScheduledOperationPlan {
    private readonly id: string;
    private readonly targetDate: Date;
    private readonly vvnSummaries: VvnSummary[];
    private readonly resourceAssignments: ResourceAssignment[];
    private readonly plannedOperations: PlannedOperation[];
    private readonly metadata: ScheduledPlanMetadata;

    constructor(props: {
        id: string;
        targetDate: Date;
        vvnSummaries: VvnSummary[];
        resourceAssignments: ResourceAssignment[];
        plannedOperations: PlannedOperation[];
        metadata: ScheduledPlanMetadata;
    }) {
        this.id = props.id;
        this.targetDate = props.targetDate;
        this.vvnSummaries = props.vvnSummaries || [];
        this.resourceAssignments = props.resourceAssignments || [];
        this.plannedOperations = props.plannedOperations || [];
        this.metadata = props.metadata;

        this.validate();
    }

    /**
     * Validate the scheduled operation plan data
     */
    private validate(): void {
        if (!this.id || this.id.trim().length === 0) {
            throw new ValidationError('id', 'Plan ID is required');
        }

        if (!(this.targetDate instanceof Date) || isNaN(this.targetDate.getTime())) {
            throw new ValidationError('targetDate', 'Target date must be a valid date');
        }

        if (!this.metadata) {
            throw new ValidationError('metadata', 'Plan metadata is required');
        }

        if (!this.metadata.author || this.metadata.author.trim().length === 0) {
            throw new ValidationError('metadata.author', 'Author is required');
        }

        if (!this.metadata.authorId || this.metadata.authorId.trim().length === 0) {
            throw new ValidationError('metadata.authorId', 'Author ID is required');
        }

        const validAlgorithms: AlgorithmType[] = ['simple', 'optimal', 'heuristic', 'genetic'];
        if (!validAlgorithms.includes(this.metadata.algorithmUsed)) {
            throw new ValidationError('metadata.algorithmUsed', `Algorithm must be one of: ${validAlgorithms.join(', ')}`);
        }
    }

    // Getters
    getId(): string {
        return this.id;
    }

    getTargetDate(): Date {
        return new Date(this.targetDate);
    }

    getVvnSummaries(): VvnSummary[] {
        return [...this.vvnSummaries];
    }

    getResourceAssignments(): ResourceAssignment[] {
        return [...this.resourceAssignments];
    }

    getPlannedOperations(): PlannedOperation[] {
        return [...this.plannedOperations];
    }

    getMetadata(): ScheduledPlanMetadata {
        return {
            ...this.metadata,
            creationDate: new Date(this.metadata.creationDate)
        };
    }

    /**
     * Get count of VVNs in this plan
     */
    getVvnCount(): number {
        return this.vvnSummaries.length;
    }

    /**
     * Get total number of resource assignments
     */
    getTotalResourceAssignments(): number {
        return this.resourceAssignments.length;
    }

    /**
     * Get total number of planned operations
     */
    getTotalPlannedOperations(): number {
        return this.plannedOperations.length;
    }

    /**
     * Get total estimated duration of all operations
     */
    getTotalEstimatedDuration(): number {
        return this.plannedOperations.reduce((total, op) => total + op.estimatedDuration, 0);
    }

    /**
     * Convert to plain object for serialization
     */
    toPlainObject(): {
        id: string;
        targetDate: string;
        vvnSummaries: Array<{
            vvnId: string;
            vesselId: string;
            vesselName: string;
            estimatedArrival: string;
            estimatedDeparture: string;
            berthId: string;
        }>;
        resourceAssignments: ReturnType<ResourceAssignment['toPlainObject']>[];
        plannedOperations: Array<{
            operationId: string;
            cargoType: string;
            quantity: number;
            estimatedDuration: number;
            assignedResources: string[];
            scheduledStart: string;
            scheduledEnd: string;
        }>;
        metadata: {
            creationDate: string;
            author: string;
            authorId: string;
            algorithmUsed: AlgorithmType;
        };
    } {
        return {
            id: this.id,
            targetDate: this.targetDate.toISOString(),
            vvnSummaries: this.vvnSummaries.map(vvn => ({
                vvnId: vvn.vvnId,
                vesselId: vvn.vesselId,
                vesselName: vvn.vesselName,
                estimatedArrival: vvn.estimatedArrival.toISOString(),
                estimatedDeparture: vvn.estimatedDeparture.toISOString(),
                berthId: vvn.berthId
            })),
            resourceAssignments: this.resourceAssignments.map(ra => ra.toPlainObject()),
            plannedOperations: this.plannedOperations.map(op => ({
                operationId: op.operationId,
                cargoType: op.cargoType,
                quantity: op.quantity,
                estimatedDuration: op.estimatedDuration,
                assignedResources: [...op.assignedResources],
                scheduledStart: op.scheduledStart.toISOString(),
                scheduledEnd: op.scheduledEnd.toISOString()
            })),
            metadata: {
                creationDate: this.metadata.creationDate.toISOString(),
                author: this.metadata.author,
                authorId: this.metadata.authorId,
                algorithmUsed: this.metadata.algorithmUsed
            }
        };
    }
}
