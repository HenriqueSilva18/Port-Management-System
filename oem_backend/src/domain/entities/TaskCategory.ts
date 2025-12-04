import { ValidationError } from '../../shared/errors';

/**
 * Task type enum
 */
export enum TaskType {
  INSPECTION = 'INSPECTION',
  MAINTENANCE = 'MAINTENANCE',
  CLEANING = 'CLEANING',
  SECURITY = 'SECURITY',
  OTHER = 'OTHER'
}

/**
 * Task Category Entity
 * Represents a classification of complementary tasks
 * Domain entity with business logic - framework independent
 */
export class TaskCategory {
  private id: string;
  private name: string;
  private description: string;
  private type: TaskType;
  private createdAt: Date;

  constructor(props: {
    id: string;
    name: string;
    description: string;
    type: TaskType;
    createdAt?: Date;
  }) {
    this.id = props.id;
    this.name = props.name;
    this.description = props.description;
    this.type = props.type;
    this.createdAt = props.createdAt || new Date();

    this.validate();
  }

  /**
   * Validate task category data
   */
  validate(): void {
    if (!this.id || this.id.trim().length === 0) {
      throw new ValidationError('id', 'Task category ID is required');
    }

    // Validate ID format: TCAT followed by 4 digits
    const pattern = /^TCAT\d{4}$/;
    if (!pattern.test(this.id)) {
      throw new ValidationError('id', 'Task category ID must follow format TCAT0001');
    }

    if (!this.name || this.name.trim().length === 0) {
      throw new ValidationError('name', 'Name is required');
    }

    if (this.name.length > 100) {
      throw new ValidationError('name', 'Name cannot exceed 100 characters');
    }

    if (this.description && this.description.length > 500) {
      throw new ValidationError('description', 'Description cannot exceed 500 characters');
    }

    if (!Object.values(TaskType).includes(this.type)) {
      throw new ValidationError('type', `Type must be one of: ${Object.values(TaskType).join(', ')}`);
    }
  }

  // Getters
  getId(): string {
    return this.id;
  }

  getName(): string {
    return this.name;
  }

  getDescription(): string {
    return this.description;
  }

  getType(): TaskType {
    return this.type;
  }

  getCreatedAt(): Date {
    return new Date(this.createdAt);
  }
}
