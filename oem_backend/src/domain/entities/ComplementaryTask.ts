import { VesselVisitExecutionId } from '../value-objects/VesselVisitExecutionId';
import { ValidationError } from '../../shared/errors';

/**
 * Task status enum
 */
export enum TaskStatus {
  PENDING = 'PENDING',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED'
}

/**
 * Complementary Task Entity
 * Represents non-cargo activities during vessel visit execution
 * Domain entity with business logic - framework independent
 */
export class ComplementaryTask {
  private id: string;
  private vesselVisitExecutionId: VesselVisitExecutionId;
  private categoryId: string;
  private description: string;
  private duration: number; // in seconds
  private resourcesUsed: string[];
  private status: TaskStatus;
  private observations: string;
  private createdAt: Date;
  private updatedAt: Date;

  constructor(props: {
    id: string;
    vesselVisitExecutionId: VesselVisitExecutionId;
    categoryId: string;
    description: string;
    duration: number;
    resourcesUsed?: string[];
    status?: TaskStatus;
    observations?: string;
    createdAt?: Date;
    updatedAt?: Date;
  }) {
    this.id = props.id;
    this.vesselVisitExecutionId = props.vesselVisitExecutionId;
    this.categoryId = props.categoryId;
    this.description = props.description;
    this.duration = props.duration;
    this.resourcesUsed = props.resourcesUsed || [];
    this.status = props.status || TaskStatus.PENDING;
    this.observations = props.observations || '';
    this.createdAt = props.createdAt || new Date();
    this.updatedAt = props.updatedAt || new Date();

    this.validate();
  }

  /**
   * Validate complementary task data
   */
  validate(): void {
    if (!this.id || this.id.trim().length === 0) {
      throw new ValidationError('id', 'Task ID is required');
    }

    // Validate ID format: CTASK followed by 7 digits
    const pattern = /^CTASK\d{7}$/;
    if (!pattern.test(this.id)) {
      throw new ValidationError('id', 'Task ID must follow format CTASK0000001');
    }

    if (!this.categoryId || this.categoryId.trim().length === 0) {
      throw new ValidationError('categoryId', 'Category ID is required');
    }

    if (!this.description || this.description.trim().length === 0) {
      throw new ValidationError('description', 'Description is required');
    }

    if (this.description.length > 500) {
      throw new ValidationError('description', 'Description cannot exceed 500 characters');
    }

    if (this.duration <= 0) {
      throw new ValidationError('duration', 'Duration must be positive');
    }

    if (this.observations && this.observations.length > 1000) {
      throw new ValidationError('observations', 'Observations cannot exceed 1000 characters');
    }

    if (!Object.values(TaskStatus).includes(this.status)) {
      throw new ValidationError('status', `Status must be one of: ${Object.values(TaskStatus).join(', ')}`);
    }
  }

  /**
   * Update task duration
   */
  updateDuration(newDuration: number): void {
    if (newDuration <= 0) {
      throw new ValidationError('duration', 'Duration must be positive');
    }

    this.duration = newDuration;
    this.updatedAt = new Date();
  }

  /**
   * Update task status
   */
  updateStatus(newStatus: TaskStatus): void {
    if (!Object.values(TaskStatus).includes(newStatus)) {
      throw new ValidationError('status', `Status must be one of: ${Object.values(TaskStatus).join(', ')}`);
    }

    this.status = newStatus;
    this.updatedAt = new Date();
  }

  /**
   * Add observation to the task
   */
  addObservation(observation: string): void {
    if (!observation || observation.trim().length === 0) {
      throw new ValidationError('observation', 'Observation cannot be empty');
    }

    // Append to existing observations
    if (this.observations) {
      this.observations += '\n' + observation.trim();
    } else {
      this.observations = observation.trim();
    }

    if (this.observations.length > 1000) {
      throw new ValidationError('observations', 'Observations cannot exceed 1000 characters');
    }

    this.updatedAt = new Date();
  }

  // Getters
  getId(): string {
    return this.id;
  }

  getVesselVisitExecutionId(): VesselVisitExecutionId {
    return this.vesselVisitExecutionId;
  }

  getCategoryId(): string {
    return this.categoryId;
  }

  getDescription(): string {
    return this.description;
  }

  getDuration(): number {
    return this.duration;
  }

  getResourcesUsed(): string[] {
    return [...this.resourcesUsed];
  }

  getStatus(): TaskStatus {
    return this.status;
  }

  getObservations(): string {
    return this.observations;
  }

  getCreatedAt(): Date {
    return new Date(this.createdAt);
  }

  getUpdatedAt(): Date {
    return new Date(this.updatedAt);
  }

  /**
   * Check if task is completed
   */
  isCompleted(): boolean {
    return this.status === TaskStatus.COMPLETED;
  }

  /**
   * Check if task is in progress
   */
  isInProgress(): boolean {
    return this.status === TaskStatus.IN_PROGRESS;
  }
}
