import { ValidationError } from '../../shared/errors';

/**
 * Task Category Entity
 * Represents a classification of complementary tasks
 * Domain entity with business logic - framework independent
 * US 4.1.14 - Complementary Task Categories
 */
export class TaskCategory {
  private id: string;
  private name: string;
  private description: string;
  private defaultDurationMinutes?: number;
  private createdAt: Date;

  constructor(props: {
    id: string;
    name: string;
    description: string;
    defaultDurationMinutes?: number;
    createdAt?: Date;
  }) {
    this.id = props.id;
    this.name = props.name;
    this.description = props.description;
    this.defaultDurationMinutes = props.defaultDurationMinutes;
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

    // Validate ID format: TCAT or CTC followed by digits
    const pattern = /^(TCAT|CTC)\d{3,4}$/;
    if (!pattern.test(this.id)) {
      throw new ValidationError('id', 'Task category ID must follow format TCAT0001 or CTC001');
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

    if (this.defaultDurationMinutes !== undefined && this.defaultDurationMinutes < 1) {
      throw new ValidationError('defaultDurationMinutes', 'Default duration must be at least 1 minute');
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

  getDefaultDurationMinutes(): number | undefined {
    return this.defaultDurationMinutes;
  }

  getCreatedAt(): Date {
    return new Date(this.createdAt);
  }
}
