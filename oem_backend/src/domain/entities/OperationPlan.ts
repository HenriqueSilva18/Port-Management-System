import { OperationPlanId } from '../value-objects/OperationPlanId';
import { ValidationError, BusinessRuleError } from '../../shared/errors';

/**
 * Operation type enum - loading or unloading containers
 */
export enum OperationType {
  LOADING = 'LOADING',
  UNLOADING = 'UNLOADING'
}

/**
 * Operation status enum
 */
export enum OperationStatus {
  TO_START_NO_DELAY = 'TO_START_NO_DELAY',
  TO_START_DELAYED = 'TO_START_DELAYED',
  STARTED = 'STARTED',
  COMPLETE = 'COMPLETE'
}

/**
 * Represents a single operation within an operation plan
 */
export interface Operation {
  type: OperationType;
  containerIso: string;
  sequenceNumber: number;
  startTime: Date;
  endTime: Date;
  status: OperationStatus;
  assignedCrane?: string;
  assignedStaff?: string[];
}

/**
 * Audit metadata for the operation plan
 */
export interface PlanMetadata {
  creationDate: Date;
  author: string;
  authorId: string;
  authorEmail: string;
  algorithmUsed: string;
}

/**
 * Vessel information embedded in operation plan for search/filtering (US 4.1.3)
 */
export interface VesselInfo {
  imo: string;            // Vessel IMO number (e.g., "IMO1234567")
  name: string;           // Vessel name
  assignedDock?: string;  // Assigned dock from notification
}

/**
 * Operation Plan Entity
 * Represents a plan with a 1:1 relationship to a notification
 * Contains a list of operations (loading/unloading) with sequence numbers
 */
export class OperationPlan {
  private readonly id: OperationPlanId;
  private readonly notificationId: string;
  private vesselInfo?: VesselInfo;  // Optional for backward compatibility
  private operations: Operation[];
  private readonly delay: number;  // Delay in minutes for this vessel
  private readonly metadata: PlanMetadata;
  private readonly createdAt: Date;
  private updatedAt: Date;

  constructor(props: {
    id: OperationPlanId;
    notificationId: string;
    vesselInfo?: VesselInfo;
    operations: Operation[];
    delay?: number;
    metadata: PlanMetadata;
    createdAt?: Date;
    updatedAt?: Date;
  }) {
    this.id = props.id;
    this.notificationId = props.notificationId;
    this.vesselInfo = props.vesselInfo;
    this.operations = props.operations || [];
    this.delay = props.delay || 0;
    this.metadata = props.metadata;
    this.createdAt = props.createdAt || new Date();
    this.updatedAt = props.updatedAt || new Date();

    this.validate();
  }

  /**
   * Validate the operation plan data
   */
  private validate(): void {
    if (!this.notificationId || this.notificationId.trim().length === 0) {
      throw new ValidationError('notificationId', 'Notification ID is required');
    }

    if (!this.operations || this.operations.length === 0) {
      throw new ValidationError('operations', 'At least one operation is required');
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

    // authorEmail is optional for compatibility
    if (!this.metadata.authorEmail) {
      // Defaulting happens in Use Case or Repository
    }

    if (!this.metadata.algorithmUsed || this.metadata.algorithmUsed.trim().length === 0) {
      throw new ValidationError('metadata.algorithmUsed', 'Algorithm used is required');
    }

    // Validate each operation
    this.operations.forEach((op, index) => {
      this.validateOperation(op, index);
    });

    // Validate sequence numbers are unique and sequential
    this.validateSequenceNumbers();
  }

  /**
   * Validate a single operation
   */
  private validateOperation(operation: Operation, index: number): void {
    if (!Object.values(OperationType).includes(operation.type)) {
      throw new ValidationError(
        `operations[${index}].type`,
        `Invalid operation type. Must be one of: ${Object.values(OperationType).join(', ')}`
      );
    }

    if (!operation.containerIso || operation.containerIso.trim().length === 0) {
      throw new ValidationError(`operations[${index}].containerIso`, 'Container ISO is required');
    }

    if (!Number.isInteger(operation.sequenceNumber) || operation.sequenceNumber < 1) {
      throw new ValidationError(`operations[${index}].sequenceNumber`, 'Sequence number must be a positive integer');
    }

    if (!operation.startTime || !(operation.startTime instanceof Date) || isNaN(operation.startTime.getTime())) {
      throw new ValidationError(`operations[${index}].startTime`, 'Start time must be a valid date');
    }

    if (!operation.endTime || !(operation.endTime instanceof Date) || isNaN(operation.endTime.getTime())) {
      throw new ValidationError(`operations[${index}].endTime`, 'End time must be a valid date');
    }

    if (operation.startTime >= operation.endTime) {
      throw new BusinessRuleError(`Operation at index ${index}: start time must be before end time`);
    }

    if (!Object.values(OperationStatus).includes(operation.status)) {
      throw new ValidationError(
        `operations[${index}].status`,
        `Invalid operation status. Must be one of: ${Object.values(OperationStatus).join(', ')}`
      );
    }
  }

  /**
   * Validate that sequence numbers are unique
   */
  private validateSequenceNumbers(): void {
    const sequenceNumbers = this.operations.map(op => op.sequenceNumber);
    const uniqueSequenceNumbers = new Set(sequenceNumbers);

    if (sequenceNumbers.length !== uniqueSequenceNumbers.size) {
      throw new BusinessRuleError('Sequence numbers must be unique across all operations');
    }
  }

  /**
   * Add a new operation
   */
  addOperation(operation: Operation): void {
    this.validateOperation(operation, this.operations.length);

    // Check for duplicate sequence number
    if (this.operations.some(op => op.sequenceNumber === operation.sequenceNumber)) {
      throw new BusinessRuleError(`Operation with sequence number ${operation.sequenceNumber} already exists`);
    }

    this.operations.push(operation);
    this.updatedAt = new Date();
  }

  /**
   * Update an operation by sequence number
   */
  updateOperation(sequenceNumber: number, updatedOperation: Partial<Operation>): void {
    const index = this.operations.findIndex(op => op.sequenceNumber === sequenceNumber);

    if (index === -1) {
      throw new BusinessRuleError(`Operation with sequence number ${sequenceNumber} not found`);
    }

    const currentOperation = this.operations[index];
    const newOperation: Operation = {
      ...currentOperation,
      ...updatedOperation
    };

    this.validateOperation(newOperation, index);
    this.operations[index] = newOperation;
    this.updatedAt = new Date();
  }

  /**
   * Update operation status
   */
  updateOperationStatus(sequenceNumber: number, status: OperationStatus): void {
    this.updateOperation(sequenceNumber, { status });
  }

  /**
   * Remove an operation by sequence number
   */
  removeOperation(sequenceNumber: number): void {
    const index = this.operations.findIndex(op => op.sequenceNumber === sequenceNumber);

    if (index === -1) {
      throw new BusinessRuleError(`Operation with sequence number ${sequenceNumber} not found`);
    }

    this.operations.splice(index, 1);

    if (this.operations.length === 0) {
      throw new BusinessRuleError('Cannot remove last operation. Operation plan must have at least one operation');
    }

    this.updatedAt = new Date();
  }

  /**
   * Get operations sorted by sequence number
   */
  getOperationsSorted(): Operation[] {
    return [...this.operations].sort((a, b) => a.sequenceNumber - b.sequenceNumber);
  }

  // Getters
  getId(): OperationPlanId {
    return this.id;
  }

  getNotificationId(): string {
    return this.notificationId;
  }

  getVesselInfo(): VesselInfo | undefined {
    return this.vesselInfo ? { ...this.vesselInfo } : undefined;
  }

  getOperations(): Operation[] {
    return [...this.operations];
  }

  getDelay(): number {
    return this.delay;
  }

  getMetadata(): PlanMetadata {
    return {
      ...this.metadata,
      creationDate: new Date(this.metadata.creationDate)
    };
  }

  getCreatedAt(): Date {
    return new Date(this.createdAt);
  }

  getUpdatedAt(): Date {
    return new Date(this.updatedAt);
  }

  /**
   * Get operation by sequence number
   */
  getOperationBySequence(sequenceNumber: number): Operation | undefined {
    return this.operations.find(op => op.sequenceNumber === sequenceNumber);
  }

  /**
   * Get total number of operations
   */
  getOperationCount(): number {
    return this.operations.length;
  }

  /**
   * Get operations by type
   */
  getOperationsByType(type: OperationType): Operation[] {
    return this.operations.filter(op => op.type === type);
  }

  /**
   * Get operations by status
   */
  getOperationsByStatus(status: OperationStatus): Operation[] {
    return this.operations.filter(op => op.status === status);
  }

  /**
   * Check if all operations are complete
   */
  isComplete(): boolean {
    return this.operations.every(op => op.status === OperationStatus.COMPLETE);
  }

  /**
   * Get the next operation to start (first non-complete by sequence)
   */
  getNextOperation(): Operation | undefined {
    return this.getOperationsSorted().find(op => op.status !== OperationStatus.COMPLETE);
  }
}
