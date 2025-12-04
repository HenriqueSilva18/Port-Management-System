import { ValidationError } from '../../shared/errors';

/**
 * Value Object for Operation Plan ID
 * Format: OPL0000001
 * Immutable identifier for operation plans
 */
export class OperationPlanId {
  private readonly value: string;

  constructor(value: string) {
    this.validate(value);
    this.value = value;
  }

  private validate(value: string): void {
    if (!value || value.trim().length === 0) {
      throw new ValidationError('operationPlanId', 'Operation Plan ID cannot be empty');
    }

    // Validate format: OPL followed by 7 digits
    const pattern = /^OPL\d{7}$/;
    if (!pattern.test(value)) {
      throw new ValidationError('operationPlanId', 'Operation Plan ID must follow format OPL0000001');
    }
  }

  getValue(): string {
    return this.value;
  }

  equals(other: OperationPlanId): boolean {
    return this.value === other.value;
  }

  toString(): string {
    return this.value;
  }
}
