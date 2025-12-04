import { ValidationError } from '../../shared/errors';

/**
 * Value Object for Incident ID
 * Format: INC0000001
 * Immutable identifier for incidents
 */
export class IncidentId {
  private readonly value: string;

  constructor(value: string) {
    this.validate(value);
    this.value = value;
  }

  private validate(value: string): void {
    if (!value || value.trim().length === 0) {
      throw new ValidationError('incidentId', 'Incident ID cannot be empty');
    }

    // Validate format: INC followed by 7 digits
    const pattern = /^INC\d{7}$/;
    if (!pattern.test(value)) {
      throw new ValidationError('incidentId', 'Incident ID must follow format INC0000001');
    }
  }

  getValue(): string {
    return this.value;
  }

  equals(other: IncidentId): boolean {
    return this.value === other.value;
  }

  toString(): string {
    return this.value;
  }
}
