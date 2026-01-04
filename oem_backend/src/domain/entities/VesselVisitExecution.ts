import { VesselVisitExecutionId } from '../value-objects/VesselVisitExecutionId';
import { OperationPlanId } from '../value-objects/OperationPlanId';
import { ValidationError, BusinessRuleError } from '../../shared/errors';
import { OperationPlan, Operation } from './OperationPlan';
import { PlannedOperation } from './ScheduledOperationPlan';

/**
 * Execution status enum
 */
export enum ExecutionStatus {
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED'
}

/**
 * Executed operation status enum
 */
export enum ExecutedOperationStatus {
  STARTED = 'STARTED',
  COMPLETED = 'COMPLETED',
  DELAYED = 'DELAYED',
  CANCELLED = 'CANCELLED'
}

/**
 * Represents an executed operation
 */
export interface ExecutedOperation {
  operationId: string;
  cargoType: string;
  quantity: number;
  actualDuration: number; // in seconds
  resourcesUsed: string[];
  actualStart: Date;
  actualEnd: Date;
  status?: ExecutedOperationStatus; // NEW: Operation execution status
  plannedOperationSequence?: number; // NEW: Link to planned operation
  operationType?: 'LOADING' | 'UNLOADING'; // NEW: Operation type
}

/**
 * Comparison result between planned and executed operations
 */
export interface ComparisonResult {
  arrivalDeviation: number; // in seconds (positive = late, negative = early)
  departureDeviation: number | null; // in seconds (null if not departed yet)
  operationDeviations: Array<{
    operationId: string;
    durationDeviation: number; // in seconds
    quantityDeviation: number;
    startDeviation: number; // in seconds
  }>;
  totalDurationDeviation: number; // in seconds
}

/**
 * Vessel Visit Execution Entity
 * Represents the actual execution of a vessel visit
 * Domain entity with business logic - framework independent
 */
export class VesselVisitExecution {
  private id: VesselVisitExecutionId;
  private vesselId: string;
  private notificationId?: string;
  private operationPlanId: OperationPlanId | null;
  private actualArrival: Date;
  private actualDeparture: Date | null;
  private actualUnberth: Date | null;
  private actualDockId: string | null;
  private executedOperations: ExecutedOperation[];
  private status: ExecutionStatus;
  private author: string;
  private createdAt: Date;
  private updatedAt: Date;

  // New fields for Delay Tracking (Requirement 3.3)
  private arrivalDelay: number | null = null;
  private departureDelay: number | null = null;
  private totalDelay: number | null = null;
  private expectedArrival: Date | null = null;
  private expectedDeparture: Date | null = null;

  constructor(props: {
    id: VesselVisitExecutionId;
    vesselId: string;
    notificationId?: string;
    operationPlanId?: OperationPlanId | null;
    actualArrival: Date;
    actualDeparture?: Date | null;
    actualUnberth?: Date | null;
    actualDockId?: string | null;
    executedOperations?: ExecutedOperation[];
    status?: ExecutionStatus;
    author: string;
    createdAt?: Date;
    updatedAt?: Date;
    // Delay props
    arrivalDelay?: number | null;
    departureDelay?: number | null;
    totalDelay?: number | null;
    expectedArrival?: Date | null;
    expectedDeparture?: Date | null;
  }) {
    this.id = props.id;
    this.vesselId = props.vesselId;
    this.notificationId = props.notificationId;
    this.operationPlanId = props.operationPlanId || null;
    this.actualArrival = props.actualArrival;
    this.actualDeparture = props.actualDeparture || null;
    this.actualDockId = props.actualDockId || null;
    this.actualUnberth = props.actualUnberth || null; // NEW: Initialize unberth time
    this.executedOperations = props.executedOperations || [];
    this.status = props.status || ExecutionStatus.IN_PROGRESS;
    this.author = props.author;
    this.createdAt = props.createdAt || new Date();
    this.updatedAt = props.updatedAt || new Date();

    // Initialize delay fields
    this.arrivalDelay = props.arrivalDelay !== undefined ? props.arrivalDelay : null;
    this.departureDelay = props.departureDelay !== undefined ? props.departureDelay : null;
    this.totalDelay = props.totalDelay !== undefined ? props.totalDelay : null;
    this.expectedArrival = props.expectedArrival || null;
    this.expectedDeparture = props.expectedDeparture || null;

    this.validate();
  }

  /**
   * Validate the vessel visit execution data
   */
  private validate(): void {
    if (!this.vesselId || this.vesselId.trim().length === 0) {
      throw new ValidationError('vesselId', 'Vessel ID is required');
    }

    if (!this.author || this.author.trim().length === 0) {
      throw new ValidationError('author', 'Author is required');
    }

    if (!this.actualArrival || !(this.actualArrival instanceof Date)) {
      throw new ValidationError('actualArrival', 'Actual arrival must be a valid date');
    }

    // Validate temporal consistency
    this.validateTemporalConsistency();

    // Validate unberth time if present
    if (this.actualUnberth) {
      if (!(this.actualUnberth instanceof Date)) {
        throw new ValidationError('actualUnberth', 'Actual unberth must be a valid date');
      }
      if (this.actualUnberth < this.actualArrival) {
        throw new BusinessRuleError('Unberth time cannot be before arrival time');
      }
      if (this.actualDeparture && this.actualUnberth > this.actualDeparture) {
        throw new BusinessRuleError('Unberth time cannot be after departure time');
      }
    }

    // Validate executed operations
    this.executedOperations.forEach((op, index) => {
      this.validateExecutedOperation(op, index);
    });
  }

  /**
   * Validate temporal consistency (arrival before departure)
   */
  validateTemporalConsistency(): void {
    if (this.actualDeparture && this.actualArrival >= this.actualDeparture) {
      throw new BusinessRuleError('Arrival time must be before departure time');
    }
  }

  /**
   * Validate a single executed operation
   */
  private validateExecutedOperation(operation: ExecutedOperation, index: number): void {
    if (!operation.operationId || operation.operationId.trim().length === 0) {
      throw new ValidationError(`executedOperations[${index}].operationId`, 'Operation ID is required');
    }

    if (!operation.cargoType || operation.cargoType.trim().length === 0) {
      throw new ValidationError(`executedOperations[${index}].cargoType`, 'Cargo type is required');
    }

    if (operation.quantity <= 0) {
      throw new ValidationError(`executedOperations[${index}].quantity`, 'Quantity must be positive');
    }

    if (operation.actualDuration <= 0) {
      throw new ValidationError(`executedOperations[${index}].actualDuration`, 'Actual duration must be positive');
    }

    if (!operation.actualStart || !(operation.actualStart instanceof Date)) {
      throw new ValidationError(`executedOperations[${index}].actualStart`, 'Actual start must be a valid date');
    }

    if (!operation.actualEnd || !(operation.actualEnd instanceof Date)) {
      throw new ValidationError(`executedOperations[${index}].actualEnd`, 'Actual end must be a valid date');
    }

    if (operation.actualStart >= operation.actualEnd) {
      throw new BusinessRuleError(`Executed operation ${operation.operationId}: actual start must be before actual end`);
    }
  }

  /**
   * Record arrival time
   */
  recordArrival(arrivalTime: Date): void {
    if (!(arrivalTime instanceof Date) || isNaN(arrivalTime.getTime())) {
      throw new ValidationError('arrivalTime', 'Arrival time must be a valid date');
    }

    this.actualArrival = arrivalTime;
    this.validateTemporalConsistency();
    this.updatedAt = new Date();
  }

  /**
   * Record departure time
   */
  recordDeparture(departureTime: Date): void {
    if (!(departureTime instanceof Date) || isNaN(departureTime.getTime())) {
      throw new ValidationError('departureTime', 'Departure time must be a valid date');
    }

    this.actualDeparture = departureTime;
    this.validateTemporalConsistency();

    // Update status to completed if not already
    if (this.status === ExecutionStatus.IN_PROGRESS) {
      this.status = ExecutionStatus.COMPLETED;
    }

    this.updatedAt = new Date();
  }

  /**
   * Add an executed operation
   */
  addExecutedOperation(operation: ExecutedOperation): void {
    this.validateExecutedOperation(operation, this.executedOperations.length);
    this.executedOperations.push(operation);
    this.updatedAt = new Date();
  }

  /**
   * Update the status of an executed operation (US 4.1.9)
   */
  updateExecutedOperationStatus(operationId: string, status: ExecutedOperationStatus): void {
    const operation = this.executedOperations.find(op => op.operationId === operationId);
    if (!operation) {
      throw new BusinessRuleError(`Executed operation with ID ${operationId} not found`);
    }
    operation.status = status;
    this.updatedAt = new Date();
  }

  /**
   * Replace all executed operations (US 4.1.9)
   * Used when the operator modifies execution data
   */
  updateExecutedOperations(operations: ExecutedOperation[]): void {
    // Check if any existing completed operations are being modified
    this.executedOperations.forEach(existingOp => {
      if (existingOp.status === ExecutedOperationStatus.COMPLETED) {
        // Find the operation in the new list
        const newOp = operations.find(op => op.operationId === existingOp.operationId);

        if (!newOp) {
          throw new BusinessRuleError(`Cannot remove completed operation: ${existingOp.operationId}`);
        }

        // Check if critical fields have changed
        if (
          newOp.status !== ExecutedOperationStatus.COMPLETED ||
          newOp.quantity !== existingOp.quantity ||
          newOp.cargoType !== existingOp.cargoType ||
          newOp.actualStart.getTime() !== existingOp.actualStart.getTime() ||
          newOp.actualEnd.getTime() !== existingOp.actualEnd.getTime()
        ) {
          throw new BusinessRuleError(`Cannot modify completed operation: ${existingOp.operationId}`);
        }
      }
    });

    // Validate all operations first
    operations.forEach((op, index) => {
      this.validateExecutedOperation(op, index);
    });

    this.executedOperations = [...operations];
    this.updatedAt = new Date();
  }

  /**
   * Clear all executed operations
   */
  clearExecutedOperations(): void {
    this.executedOperations = [];
    this.updatedAt = new Date();
  }

  /**
   * Compare this execution with the operation plan
   * Note: Uses the new Operation structure from OperationPlan
   * Allows comparison when plan was found via notificationId fallback (operationPlanId may be null)
   */
  compareWithPlan(plan: OperationPlan): ComparisonResult {
    // Only validate operationPlanId match if it's set on this execution
    // When null, it means the plan was found via notificationId fallback
    if (this.operationPlanId && !this.operationPlanId.equals(plan.getId())) {
      throw new BusinessRuleError('Cannot compare with a different operation plan');
    }

    const operations = plan.getOperationsSorted();

    // Calculate arrival deviation using first operation's start time as reference
    const firstOp = operations[0];
    const arrivalDeviation = firstOp
      ? Math.floor((this.actualArrival.getTime() - firstOp.startTime.getTime()) / 1000)
      : 0;

    // Calculate departure deviation
    let departureDeviation: number | null = null;
    if (this.actualDeparture && operations.length > 0) {
      const lastOp = operations[operations.length - 1];
      departureDeviation = Math.floor((this.actualDeparture.getTime() - lastOp.endTime.getTime()) / 1000);
    }

    // Calculate operation deviations
    // Note: The new structure uses sequenceNumber instead of operationId for matching
    const operationDeviations = this.executedOperations.map(executed => {
      // Try to match by sequence or containerIso
      const planned = operations.find((op: Operation) => op.containerIso === executed.operationId);

      if (!planned) {
        return {
          operationId: executed.operationId,
          durationDeviation: 0,
          quantityDeviation: executed.quantity,
          startDeviation: 0
        };
      }

      // Calculate duration from startTime to endTime for the planned operation
      const plannedDuration = Math.floor((planned.endTime.getTime() - planned.startTime.getTime()) / 1000);

      return {
        operationId: executed.operationId,
        durationDeviation: executed.actualDuration - plannedDuration,
        quantityDeviation: executed.quantity, // New structure doesn't have quantity
        startDeviation: Math.floor((executed.actualStart.getTime() - planned.startTime.getTime()) / 1000)
      };
    });

    // Calculate total duration deviation
    const totalPlannedDuration = operations.reduce((sum: number, op: Operation) => {
      return sum + Math.floor((op.endTime.getTime() - op.startTime.getTime()) / 1000);
    }, 0);
    const totalActualDuration = this.executedOperations.reduce((sum, op) => sum + op.actualDuration, 0);
    const totalDurationDeviation = totalActualDuration - totalPlannedDuration;

    return {
      arrivalDeviation,
      departureDeviation,
      operationDeviations,
      totalDurationDeviation
    };
  }

  // Getters
  getId(): VesselVisitExecutionId {
    return this.id;
  }

  getVesselId(): string {
    return this.vesselId;
  }

  getNotificationId(): string | undefined {
    return this.notificationId;
  }

  getOperationPlanId(): OperationPlanId | null {
    return this.operationPlanId;
  }

  getActualArrival(): Date {
    return new Date(this.actualArrival);
  }

  getActualDeparture(): Date | null {
    return this.actualDeparture ? new Date(this.actualDeparture) : null;
  }

  getActualDockId(): string | null {
    return this.actualDockId;
  }

  /**
   * Update the actual dock ID
   */
  updateActualDockId(dockId: string | null): void {
    this.actualDockId = dockId;
    this.updatedAt = new Date();
  }

  /**
   * Record berth time (actualArrival) and dock used (US 4.1.8)
   */
  recordBerthAndDock(berthTime: Date, dockId: string): void {
    if (!(berthTime instanceof Date) || isNaN(berthTime.getTime())) {
      throw new ValidationError('berthTime', 'Berth time must be a valid date');
    }

    if (!dockId || dockId.trim().length === 0) {
      throw new ValidationError('dockId', 'Dock ID is required');
    }

    // Update actualArrival with berth time
    this.actualArrival = berthTime;
    this.actualDockId = dockId;
    this.updatedAt = new Date();
  }

  getExecutedOperations(): ExecutedOperation[] {
    return [...this.executedOperations];
  }

  getStatus(): ExecutionStatus {
    return this.status;
  }

  getCreatedAt(): Date {
    return new Date(this.createdAt);
  }

  getUpdatedAt(): Date {
    return new Date(this.updatedAt);
  }

  getAuthor(): string {
    return this.author;
  }

  /**
   * Update status
   */
  updateStatus(newStatus: ExecutionStatus): void {
    this.status = newStatus;
    this.updatedAt = new Date();
  }

  // Getters for Delay Tracking
  getArrivalDelay(): number | null {
    return this.arrivalDelay;
  }

  getDepartureDelay(): number | null {
    return this.departureDelay;
  }

  getTotalDelay(): number | null {
    return this.totalDelay;
  }

  getExpectedArrival(): Date | null {
    return this.expectedArrival ? new Date(this.expectedArrival) : null;
  }

  getExpectedDeparture(): Date | null {
    return this.expectedDeparture ? new Date(this.expectedDeparture) : null;
  }

  /**
   * Update delay information
   */
  updateDelays(
    arrivalDelay: number | null,
    departureDelay: number | null,
    totalDelay: number | null,
    expectedArrival: Date | null,
    expectedDeparture: Date | null
  ): void {
    this.arrivalDelay = arrivalDelay;
    this.departureDelay = departureDelay;
    this.totalDelay = totalDelay;
    this.expectedArrival = expectedArrival;
    this.expectedDeparture = expectedDeparture;
    this.updatedAt = new Date();
  }

  /**
   * Complete the vessel visit execution
   * US 4.1.11
   */
  complete(unberthTime: Date, departureTime: Date): void {
    if (!(unberthTime instanceof Date) || isNaN(unberthTime.getTime())) {
      throw new ValidationError('unberthTime', 'Unberth time must be a valid date');
    }
    if (!(departureTime instanceof Date) || isNaN(departureTime.getTime())) {
      throw new ValidationError('departureTime', 'Departure time must be a valid date');
    }

    // Check temporal order: Arrival <= Unberth <= Departure
    if (unberthTime < this.actualArrival) {
      throw new BusinessRuleError('Unberth time cannot be before arrival time');
    }
    if (departureTime < unberthTime) {
      throw new BusinessRuleError('Departure time cannot be before unberth time');
    }

    // Check if all operations are completed or cancelled
    const incompleteOps = this.executedOperations.filter(op =>
      op.status !== ExecutedOperationStatus.COMPLETED &&
      op.status !== ExecutedOperationStatus.CANCELLED
    );

    if (incompleteOps.length > 0) {
      throw new BusinessRuleError(`Cannot complete VVE: ${incompleteOps.length} operations are not finished (IDs: ${incompleteOps.map(o => o.operationId).join(', ')})`);
    }

    this.actualUnberth = unberthTime;
    this.actualDeparture = departureTime;
    this.status = ExecutionStatus.COMPLETED;
    this.updatedAt = new Date();
  }

  getActualUnberth(): Date | null {
    return this.actualUnberth ? new Date(this.actualUnberth) : null;
  }
}
