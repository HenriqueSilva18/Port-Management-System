import { DomainError } from './DomainError';

/**
 * Error thrown when authentication fails or is missing
 * Results in HTTP 401 status code
 */
export class UnauthorizedError extends DomainError {
  constructor(message: string = 'Unauthorized') {
    super(message);
  }
}
