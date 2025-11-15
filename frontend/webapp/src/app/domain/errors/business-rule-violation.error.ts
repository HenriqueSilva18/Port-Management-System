import { DomainError } from './domain.error';

/**
 * Error thrown when a business rule is violated.
 * Examples: Approving an already approved notification, assigning a vessel to an incompatible dock.
 */
export class BusinessRuleViolationError extends DomainError {
  constructor(message: string) {
    super(message);
  }
}
