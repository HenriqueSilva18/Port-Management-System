import { ValidationError } from '../../shared/errors';

/**
 * Value Object representing a date-time range
 * Ensures start is before end
 * Immutable
 */
export class DateTimeRange {
  private readonly start: Date;
  private readonly end: Date;

  constructor(start: Date, end: Date) {
    this.validate(start, end);
    this.start = new Date(start);
    this.end = new Date(end);
  }

  private validate(start: Date, end: Date): void {
    if (!(start instanceof Date) || isNaN(start.getTime())) {
      throw new ValidationError('start', 'Start date must be a valid date');
    }

    if (!(end instanceof Date) || isNaN(end.getTime())) {
      throw new ValidationError('end', 'End date must be a valid date');
    }

    if (start >= end) {
      throw new ValidationError('dateTimeRange', 'Start date must be before end date');
    }
  }

  getStart(): Date {
    return new Date(this.start);
  }

  getEnd(): Date {
    return new Date(this.end);
  }

  /**
   * Check if a date falls within this range
   */
  contains(date: Date): boolean {
    return date >= this.start && date <= this.end;
  }

  /**
   * Get duration in milliseconds
   */
  getDurationMs(): number {
    return this.end.getTime() - this.start.getTime();
  }

  /**
   * Get duration in seconds
   */
  getDurationSeconds(): number {
    return Math.floor(this.getDurationMs() / 1000);
  }

  /**
   * Check if this range overlaps with another range
   */
  overlaps(other: DateTimeRange): boolean {
    return this.start < other.end && this.end > other.start;
  }

  equals(other: DateTimeRange): boolean {
    return this.start.getTime() === other.start.getTime() &&
           this.end.getTime() === other.end.getTime();
  }

  toString(): string {
    return `${this.start.toISOString()} - ${this.end.toISOString()}`;
  }
}
