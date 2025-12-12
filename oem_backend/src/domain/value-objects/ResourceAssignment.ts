import { ValidationError } from '../../shared/errors';

/**
 * Resource types available for scheduling
 */
export type ResourceType = 'CRANE' | 'TUGBOAT' | 'PILOT' | 'WORKER_TEAM';

/**
 * Resource Assignment Value Object
 * Represents a resource assignment within an operation plan
 * Immutable value object - framework independent
 */
export class ResourceAssignment {
    private readonly resourceId: string;
    private readonly resourceType: ResourceType;
    private readonly resourceName: string;
    private readonly assignedFrom: Date;
    private readonly assignedTo: Date;
    private readonly quantity: number;
    private readonly operationId: string;

    constructor(props: {
        resourceId: string;
        resourceType: ResourceType;
        resourceName: string;
        assignedFrom: Date;
        assignedTo: Date;
        quantity: number;
        operationId: string;
    }) {
        this.resourceId = props.resourceId;
        this.resourceType = props.resourceType;
        this.resourceName = props.resourceName;
        this.assignedFrom = props.assignedFrom;
        this.assignedTo = props.assignedTo;
        this.quantity = props.quantity;
        this.operationId = props.operationId;

        this.validate();
    }

    /**
     * Validate the resource assignment data
     */
    private validate(): void {
        if (!this.resourceId || this.resourceId.trim().length === 0) {
            throw new ValidationError('resourceId', 'Resource ID is required');
        }

        if (!this.resourceName || this.resourceName.trim().length === 0) {
            throw new ValidationError('resourceName', 'Resource name is required');
        }

        if (!this.operationId || this.operationId.trim().length === 0) {
            throw new ValidationError('operationId', 'Operation ID is required');
        }

        if (!(this.assignedFrom instanceof Date) || isNaN(this.assignedFrom.getTime())) {
            throw new ValidationError('assignedFrom', 'Assigned from must be a valid date');
        }

        if (!(this.assignedTo instanceof Date) || isNaN(this.assignedTo.getTime())) {
            throw new ValidationError('assignedTo', 'Assigned to must be a valid date');
        }

        if (this.assignedFrom >= this.assignedTo) {
            throw new ValidationError('assignedTo', 'Assigned to must be after assigned from');
        }

        if (this.quantity <= 0) {
            throw new ValidationError('quantity', 'Quantity must be positive');
        }

        const validResourceTypes: ResourceType[] = ['CRANE', 'TUGBOAT', 'PILOT', 'WORKER_TEAM'];
        if (!validResourceTypes.includes(this.resourceType)) {
            throw new ValidationError('resourceType', `Resource type must be one of: ${validResourceTypes.join(', ')}`);
        }
    }

    // Getters
    getResourceId(): string {
        return this.resourceId;
    }

    getResourceType(): ResourceType {
        return this.resourceType;
    }

    getResourceName(): string {
        return this.resourceName;
    }

    getAssignedFrom(): Date {
        return new Date(this.assignedFrom);
    }

    getAssignedTo(): Date {
        return new Date(this.assignedTo);
    }

    getQuantity(): number {
        return this.quantity;
    }

    getOperationId(): string {
        return this.operationId;
    }

    /**
     * Get assignment duration in seconds
     */
    getDuration(): number {
        return Math.floor((this.assignedTo.getTime() - this.assignedFrom.getTime()) / 1000);
    }

    /**
     * Check if this assignment overlaps with another time range
     */
    overlapsWithTimeRange(from: Date, to: Date): boolean {
        return this.assignedFrom < to && this.assignedTo > from;
    }

    /**
     * Convert to plain object for serialization
     */
    toPlainObject(): {
        resourceId: string;
        resourceType: ResourceType;
        resourceName: string;
        assignedFrom: string;
        assignedTo: string;
        quantity: number;
        operationId: string;
    } {
        return {
            resourceId: this.resourceId,
            resourceType: this.resourceType,
            resourceName: this.resourceName,
            assignedFrom: this.assignedFrom.toISOString(),
            assignedTo: this.assignedTo.toISOString(),
            quantity: this.quantity,
            operationId: this.operationId
        };
    }
}
