import { DomainError } from './domain.error';

/**
 * Error thrown when a requested domain entity or resource cannot be found.
 * Examples: Vessel not found, Notification not found, Dock not found.
 */
export class NotFoundError extends DomainError {
  constructor(message: string) {
    super(message);
  }
}
