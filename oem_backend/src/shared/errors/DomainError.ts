/**
 * Base error class for all domain errors
 * Provides foundation for custom error hierarchy
 */
export class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = this.constructor.name;
    Error.captureStackTrace(this, this.constructor);
  }
}
