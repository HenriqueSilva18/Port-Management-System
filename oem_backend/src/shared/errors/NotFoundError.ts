import { DomainError } from './DomainError';

/**
 * Error thrown when a requested resource is not found
 */
export class NotFoundError extends DomainError {
  constructor(public resource: string, public id: string) {
    super(`${resource} with id ${id} not found`);
  }
}
