import { ValidationError } from '../../shared/errors';

/**
 * Incident category enum
 */
export enum IncidentCategory {
  OPERATIONAL = 'OPERATIONAL',
  SAFETY = 'SAFETY',
  EQUIPMENT = 'EQUIPMENT',
  WEATHER = 'WEATHER',
  OTHER = 'OTHER'
}

/**
 * Incident Type Entity
 * Represents a classification of incidents
 * Domain entity with business logic - framework independent
 */
export class IncidentType {
  private id: string;
  private name: string;
  private description: string;
  private category: IncidentCategory;
  private createdAt: Date;

  constructor(props: {
    id: string;
    name: string;
    description: string;
    category: IncidentCategory;
    createdAt?: Date;
  }) {
    this.id = props.id;
    this.name = props.name;
    this.description = props.description;
    this.category = props.category;
    this.createdAt = props.createdAt || new Date();

    this.validate();
  }

  /**
   * Validate incident type data
   */
  validate(): void {
    if (!this.id || this.id.trim().length === 0) {
      throw new ValidationError('id', 'Incident type ID is required');
    }

    // Validate ID format: INCTYPE followed by 4 digits
    const pattern = /^INCTYPE\d{4}$/;
    if (!pattern.test(this.id)) {
      throw new ValidationError('id', 'Incident type ID must follow format INCTYPE0001');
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

    if (!Object.values(IncidentCategory).includes(this.category)) {
      throw new ValidationError('category', `Category must be one of: ${Object.values(IncidentCategory).join(', ')}`);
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

  getCategory(): IncidentCategory {
    return this.category;
  }

  getCreatedAt(): Date {
    return new Date(this.createdAt);
  }
}
