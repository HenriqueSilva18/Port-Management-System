import { HttpErrorResponse } from '@angular/common/http';
import { DomainError } from '@app/domain/errors/domain.error';
import { ValidationError } from '@app/domain/errors/validation.error';
import { NotFoundError } from '@app/domain/errors/not-found.error';
import { BusinessRuleViolationError } from '@app/domain/errors/business-rule-violation.error';

/**
 * Generic domain error for cases that don't fit specific error types.
 */
class GenericDomainError extends DomainError {
  constructor(message: string) {
    super(message);
  }
}

/**
 * Maps HTTP errors to domain errors.
 * This ensures that infrastructure concerns (HTTP status codes) are translated
 * into domain-level errors that the application layer can understand.
 */
export class HttpErrorMapper {
  /**
   * Maps an HTTP error response to the appropriate domain error.
   * @param httpError The HTTP error response from the backend
   * @returns A domain error instance
   */
  static toDomainError(httpError: HttpErrorResponse): DomainError {
    // Extract error message from response body if available
    const errorMessage = this.extractErrorMessage(httpError);

    switch (httpError.status) {
      case 400:
        // Bad Request - typically validation errors
        return new ValidationError(errorMessage || 'Validation failed');

      case 404:
        // Not Found
        return new NotFoundError(errorMessage || 'Resource not found');

      case 409:
        // Conflict - typically business rule violations
        return new BusinessRuleViolationError(
          errorMessage || 'Business rule violation'
        );

      case 422:
        // Unprocessable Entity - validation or business logic error
        return new ValidationError(
          errorMessage || 'Unable to process the request'
        );

      case 401:
        // Unauthorized
        return new BusinessRuleViolationError(
          errorMessage || 'Authentication required'
        );

      case 403:
        // Forbidden
        return new BusinessRuleViolationError(
          errorMessage || 'Access denied'
        );

      case 500:
      case 502:
      case 503:
      case 504:
        // Server errors
        return new GenericDomainError(
          errorMessage || 'An unexpected server error occurred'
        );

      default:
        // Generic error for other status codes
        return new GenericDomainError(
          errorMessage || `An unexpected error occurred (Status: ${httpError.status})`
        );
    }
  }

  /**
   * Extracts a user-friendly error message from the HTTP error response.
   * Handles various response formats from the backend.
   */
  private static extractErrorMessage(httpError: HttpErrorResponse): string | null {
    if (!httpError.error) {
      return null;
    }

    // Check for common error message formats
    if (typeof httpError.error === 'string') {
      return httpError.error;
    }

    if (httpError.error.message) {
      return httpError.error.message;
    }

    if (httpError.error.error) {
      return httpError.error.error;
    }

    if (httpError.error.title) {
      return httpError.error.title;
    }

    // Check for validation errors array
    if (httpError.error.errors && Array.isArray(httpError.error.errors)) {
      return httpError.error.errors.join(', ');
    }

    // Check for ASP.NET Core validation errors format
    if (httpError.error.errors && typeof httpError.error.errors === 'object') {
      const validationErrors = Object.values(httpError.error.errors)
        .flat()
        .join(', ');
      if (validationErrors) {
        return validationErrors;
      }
    }

    return null;
  }
}
