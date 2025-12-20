import { OperationPlanId } from '../value-objects/OperationPlanId';
import { ValidationError, BusinessRuleError } from '../../shared/errors';

/**
 * Represents a planned operation within an operation plan
 */
export interface PlannedOperation {
  operationId: string;
  cargoType: string;
  quantity: number;
  estimatedDuration: number; // in seconds
  assignedResources: string[];
  scheduledStart: Date;
  scheduledEnd: Date;
}

export interface VvnSummary {
  vvnId: string;
  vesselId: string;
  vesselName: string;
  estimatedArrival: Date;
  estimatedDeparture: Date;
  berthId: string;
}

export interface PlanMetadata {
  creationDate: Date;
  author: string;
  authorId: string;
  algorithmUsed: string;
}

export class OperationPlan {
  private id: OperationPlanId;
  private vesselVisitId: string;
  private targetDate: Date; // Added
  private metadata: PlanMetadata; // Added
  private vvnCount: number; // Added
  private vvnSummaries: VvnSummary[]; // Added
  private plannedOperations: PlannedOperation[];
  private createdAt: Date;
  private updatedAt: Date;

  constructor(props: {
    id: OperationPlanId;
    vesselVisitId: string;
    targetDate: Date; // Added
    metadata: PlanMetadata; // Added
    vvnCount?: number; // Added
    vvnSummaries?: VvnSummary[]; // Added
    plannedOperations: PlannedOperation[];
    createdAt?: Date;
    updatedAt?: Date;
  }) {
    this.id = props.id;
    this.vesselVisitId = props.vesselVisitId;
    this.targetDate = props.targetDate; // Added
    this.metadata = props.metadata; // Added
    this.vvnCount = props.vvnCount || 0; // Added
    this.vvnSummaries = props.vvnSummaries || []; // Added
    this.plannedOperations = props.plannedOperations || [];
    this.createdAt = props.createdAt || new Date();
    this.updatedAt = props.updatedAt || new Date();

    this.validate();
  }

  /**
   * Validate the operation plan data
   * Ensures business rules are met
   */
  validate(): void {
    if (!this.vesselVisitId || this.vesselVisitId.trim().length === 0) {
      throw new ValidationError('vesselVisitId', 'Vessel Visit ID is required');
    }

    if (!this.plannedOperations || this.plannedOperations.length === 0) {
      throw new ValidationError('plannedOperations', 'At least one planned operation is required');
    }

    // Validate each planned operation
    this.plannedOperations.forEach((op, index) => {
      this.validatePlannedOperation(op, index);
    });
  }

  /**
   * Validate a single planned operation
   */
  private validatePlannedOperation(operation: PlannedOperation, index: number): void {
    if (!operation.operationId || operation.operationId.trim().length === 0) {
      throw new ValidationError(`plannedOperations[${index}].operationId`, 'Operation ID is required');
    }

    if (!operation.cargoType || operation.cargoType.trim().length === 0) {
      throw new ValidationError(`plannedOperations[${index}].cargoType`, 'Cargo type is required');
    }

    if (operation.quantity <= 0) {
      throw new ValidationError(`plannedOperations[${index}].quantity`, 'Quantity must be positive');
    }

    if (operation.estimatedDuration <= 0) {
      throw new ValidationError(`plannedOperations[${index}].estimatedDuration`, 'Estimated duration must be positive');
    }

    if (!operation.scheduledStart || !(operation.scheduledStart instanceof Date)) {
      throw new ValidationError(`plannedOperations[${index}].scheduledStart`, 'Scheduled start must be a valid date');
    }

    if (!operation.scheduledEnd || !(operation.scheduledEnd instanceof Date)) {
      throw new ValidationError(`plannedOperations[${index}].scheduledEnd`, 'Scheduled end must be a valid date');
    }

    if (operation.scheduledStart >= operation.scheduledEnd) {
      throw new BusinessRuleError(`Planned operation ${operation.operationId}: scheduled start must be before scheduled end`);
    }
  }

  /**
   * Add a new planned operation
   */
  addPlannedOperation(operation: PlannedOperation): void {
    this.validatePlannedOperation(operation, this.plannedOperations.length);
    this.plannedOperations.push(operation);
    this.updatedAt = new Date();
  }

  /**
   * Update an existing planned operation
   */
  updatePlannedOperation(operationId: string, updatedOperation: PlannedOperation): void {
    const index = this.plannedOperations.findIndex(op => op.operationId === operationId);

    if (index === -1) {
      throw new BusinessRuleError(`Planned operation with ID ${operationId} not found`);
    }

    this.validatePlannedOperation(updatedOperation, index);
    this.plannedOperations[index] = updatedOperation;
    this.updatedAt = new Date();
  }

  /**
   * Remove a planned operation
   */
  removePlannedOperation(operationId: string): void {
    const index = this.plannedOperations.findIndex(op => op.operationId === operationId);

    if (index === -1) {
      throw new BusinessRuleError(`Planned operation with ID ${operationId} not found`);
    }

    this.plannedOperations.splice(index, 1);

    // Ensure at least one operation remains
    if (this.plannedOperations.length === 0) {
      throw new BusinessRuleError('Cannot remove last planned operation. Operation plan must have at least one operation');
    }

    this.updatedAt = new Date();
  }

  // Getters
  getId(): OperationPlanId {
    return this.id;
  }

  getVesselVisitId(): string {
    return this.vesselVisitId;
  }

  getTargetDate(): Date {
    return new Date(this.targetDate);
  }

  getMetadata(): PlanMetadata {
    return { ...this.metadata };
  }

  getVvnCount(): number {
    return this.vvnCount;
  }

  getVvnSummaries(): VvnSummary[] {
    return [...this.vvnSummaries];
  }

  getPlannedOperations(): PlannedOperation[] {
    // Return a copy to maintain immutability
    return [...this.plannedOperations];
  }

  getCreatedAt(): Date {
    return new Date(this.createdAt);
  }

  getUpdatedAt(): Date {
    return new Date(this.updatedAt);
  }

  /**
   * Get a specific planned operation by ID
   */
  getPlannedOperationById(operationId: string): PlannedOperation | undefined {
    return this.plannedOperations.find(op => op.operationId === operationId);
  }

  /**
   * Get total estimated duration of all operations
   */
  getTotalEstimatedDuration(): number {
    return this.plannedOperations.reduce((total, op) => total + op.estimatedDuration, 0);
  }
}
