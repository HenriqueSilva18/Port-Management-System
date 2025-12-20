import { DomainError } from './DomainError';

/**
 * Error thrown when a business rule is violated
 * Used for domain-specific constraints and invariants
 */
export class BusinessRuleError extends DomainError {
  constructor(message: string) {
    super(message);
  }
}
