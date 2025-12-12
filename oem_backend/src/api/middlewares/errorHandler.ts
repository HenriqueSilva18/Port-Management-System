import { Request, Response, NextFunction } from 'express';
import logger from '@shared/logger/logger';
import { DomainError } from '@shared/errors/DomainError';
import { ValidationError } from '@shared/errors/ValidationError';
import { NotFoundError } from '@shared/errors/NotFoundError';
import { BusinessRuleError } from '@shared/errors/BusinessRuleError';
import { UnauthorizedError } from '@shared/errors/UnauthorizedError';
import { ForbiddenError } from '@shared/errors/ForbiddenError';

/**
 * Error response structure
 */
interface ErrorResponse {
  error: string;
  message: string;
  field?: string;
  details?: any;
}

/**
 * Centralized error handling middleware
 * Catches all errors thrown in the application and returns appropriate HTTP responses
 * Maps domain errors to HTTP status codes and logs errors with context
 * 
 * Requirements: 10.2, 10.3, 10.4, 10.5, 10.6
 */
export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  // Extract correlation ID from request headers
  const correlationId = req.headers['x-correlation-id'] as string ||
    req.headers['x-request-id'] as string ||
    'unknown';

  // Log error with full context
  logger.error('Error occurred', err, {
    correlationId,
    path: req.path,
    method: req.method,
    query: req.query,
    body: req.body,
    userId: (req as any).user?.id,
    ip: req.ip,
  });

  // Handle ValidationError (400 Bad Request)
  if (err instanceof ValidationError) {
    const response: ErrorResponse = {
      error: 'Validation Error',
      message: err.message,
      field: err.field,
    };
    res.status(400).json(response);
    return;
  }

  // Handle NotFoundError (404 Not Found)
  if (err instanceof NotFoundError) {
    const response: ErrorResponse = {
      error: 'Not Found',
      message: err.message,
    };
    res.status(404).json(response);
    return;
  }

  // Handle BusinessRuleError (422 Unprocessable Entity)
  if (err instanceof BusinessRuleError) {
    const response: ErrorResponse = {
      error: 'Business Rule Violation',
      message: err.message,
    };
    res.status(422).json(response);
    return;
  }

  // Handle UnauthorizedError (401 Unauthorized)
  if (err instanceof UnauthorizedError) {
    const response: ErrorResponse = {
      error: 'Unauthorized',
      message: err.message,
    };
    res.status(401).json(response);
    return;
  }

  // Handle ForbiddenError (403 Forbidden)
  if (err instanceof ForbiddenError) {
    const response: ErrorResponse = {
      error: 'Forbidden',
      message: err.message,
    };
    res.status(403).json(response);
    return;
  }

  // Handle Mongoose validation errors
  if (err.name === 'ValidationError' && 'errors' in err) {
    // Extract error messages
    const messages = Object.values((err as any).errors).map((e: any) => e.message).join('; ');

    console.error('[DEBUG] Mongoose Validation Error:', JSON.stringify((err as any).errors, null, 2));

    const response: ErrorResponse = {
      error: 'Validation Error',
      message: `Invalid data provided: ${messages}`,
      details: (err as any).errors,
    };
    res.status(400).json(response);
    return;
  }

  // Handle Mongoose CastError (invalid ObjectId format)
  if (err.name === 'CastError') {
    const response: ErrorResponse = {
      error: 'Validation Error',
      message: 'Invalid ID format',
    };
    res.status(400).json(response);
    return;
  }

  // Handle MongoDB duplicate key error
  if (err.name === 'MongoError' && (err as any).code === 11000) {
    const response: ErrorResponse = {
      error: 'Duplicate Entry',
      message: 'A record with this value already exists',
    };
    res.status(409).json(response);
    return;
  }

  // Handle JWT errors
  if (err.name === 'JsonWebTokenError') {
    const response: ErrorResponse = {
      error: 'Unauthorized',
      message: 'Invalid authentication token',
    };
    res.status(401).json(response);
    return;
  }

  if (err.name === 'TokenExpiredError') {
    const response: ErrorResponse = {
      error: 'Unauthorized',
      message: 'Authentication token has expired',
    };
    res.status(401).json(response);
    return;
  }

  // Handle any other DomainError as 500 (shouldn't happen, but safety net)
  if (err instanceof DomainError) {
    const response: ErrorResponse = {
      error: 'Internal Server Error',
      message: 'An unexpected error occurred',
    };
    res.status(500).json(response);
    return;
  }

  // Generic internal server error for unhandled exceptions
  const response: ErrorResponse = {
    error: 'Internal Server Error',
    message: 'An unexpected error occurred',
  };
  res.status(500).json(response);
};

/**
 * Async error wrapper
 * Wraps async route handlers to catch rejected promises
 * Usage: router.get('/path', asyncHandler(async (req, res) => { ... }))
 */
export const asyncHandler = (
  fn: (req: Request, res: Response, next: NextFunction) => Promise<any>
) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

/**
 * 404 Not Found handler
 * Should be registered after all routes
 */
export const notFoundHandler = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const response: ErrorResponse = {
    error: 'Not Found',
    message: `Route ${req.method} ${req.path} not found`,
  };
  res.status(404).json(response);
};
