/**
 * IMO (International Maritime Organization) Number Value Object
 * Represents a unique vessel identification number
 */
export class IMO {
  private readonly value: string;

  constructor(imo: string) {
    if (!this.isValid(imo)) {
      throw new Error('Invalid IMO number. Must be in format IMO followed by 7 digits (e.g., IMO1234567)');
    }
    this.value = imo.toUpperCase();
  }

  private isValid(imo: string): boolean {
    // IMO number format: IMO followed by 7 digits
    return /^IMO\d{7}$/i.test(imo);
  }

  toString(): string {
    return this.value;
  }

  equals(other: IMO): boolean {
    if (!other) {
      return false;
    }
    return this.value === other.value;
  }

  getValue(): string {
    return this.value;
  }
}
