import { DomainError } from './DomainError';

/**
 * Error thrown when data validation fails
 * Used for input validation and business rule validation
 */
export class ValidationError extends DomainError {
  constructor(public field: string, message: string) {
    super(message);
  }
}
