import { DomainError } from './domain.error';

/**
 * Error thrown when domain validation rules are violated.
 * Examples: Invalid IMO format, invalid date ranges, missing required fields.
 */
export class ValidationError extends DomainError {
  constructor(message: string) {
    super(message);
  }
}
