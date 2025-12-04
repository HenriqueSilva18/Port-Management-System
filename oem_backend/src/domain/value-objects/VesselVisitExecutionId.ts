import { ValidationError } from '../../shared/errors';

/**
 * Value Object for Vessel Visit Execution ID
 * Format: VVE0000001
 * Immutable identifier for vessel visit executions
 */
export class VesselVisitExecutionId {
  private readonly value: string;

  constructor(value: string) {
    this.validate(value);
    this.value = value;
  }

  private validate(value: string): void {
    if (!value || value.trim().length === 0) {
      throw new ValidationError('vesselVisitExecutionId', 'Vessel Visit Execution ID cannot be empty');
    }

    // Validate format: VVE followed by 7 digits
    const pattern = /^VVE\d{7}$/;
    if (!pattern.test(value)) {
      throw new ValidationError('vesselVisitExecutionId', 'Vessel Visit Execution ID must follow format VVE0000001');
    }
  }

  getValue(): string {
    return this.value;
  }

  equals(other: VesselVisitExecutionId): boolean {
    return this.value === other.value;
  }

  toString(): string {
    return this.value;
  }
}
