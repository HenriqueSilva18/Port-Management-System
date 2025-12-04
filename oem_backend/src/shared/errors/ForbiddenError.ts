import { DomainError } from './DomainError';

/**
 * Error thrown when authorization fails
 * User is authenticated but lacks required permissions
 * Results in HTTP 403 status code
 */
export class ForbiddenError extends DomainError {
  constructor(message: string = 'Forbidden') {
    super(message);
  }
}
