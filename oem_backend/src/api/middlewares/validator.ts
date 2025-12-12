import { Request, Response, NextFunction } from 'express';
import Joi from 'joi';
import { ValidationError } from '../../shared/errors';

/**
 * Middleware factory to validate request body against a Joi schema
 * Returns 400 Bad Request with validation details if validation fails
 * 
 * @param schema - Joi schema to validate against
 * @returns Express middleware function
 */
export const validateBody = (schema: Joi.ObjectSchema) => {
    return (req: Request, res: Response, next: NextFunction) => {
        const { error, value } = schema.validate(req.body, {
            abortEarly: false, // Return all errors, not just the first one
            stripUnknown: true // Remove unknown fields
        });

        if (error) {
            const details = error.details.map(detail => ({
                field: detail.path.join('.'),
                message: detail.message
            }));

            const message = details.map(d => d.message).join('; ');

            return res.status(400).json({
                error: 'Validation Error',
                message: `Invalid input data: ${message}`,
                details
            });
        }

        // Replace request body with validated and sanitized value
        req.body = value;
        next();
    };
};

/**
 * Middleware factory to validate request query parameters against a Joi schema
 * 
 * @param schema - Joi schema to validate against
 * @returns Express middleware function
 */
export const validateQuery = (schema: Joi.ObjectSchema) => {
    return (req: Request, res: Response, next: NextFunction) => {
        const { error, value } = schema.validate(req.query, {
            abortEarly: false,
            stripUnknown: true
        });

        if (error) {
            const details = error.details.map(detail => ({
                field: detail.path.join('.'),
                message: detail.message
            }));

            return res.status(400).json({
                error: 'Validation Error',
                message: 'Invalid query parameters',
                details
            });
        }

        req.query = value;
        next();
    };
};

/**
 * Middleware factory to validate request params against a Joi schema
 * 
 * @param schema - Joi schema to validate against
 * @returns Express middleware function
 */
export const validateParams = (schema: Joi.ObjectSchema) => {
    return (req: Request, res: Response, next: NextFunction) => {
        const { error, value } = schema.validate(req.params, {
            abortEarly: false,
            stripUnknown: true
        });

        if (error) {
            const details = error.details.map(detail => ({
                field: detail.path.join('.'),
                message: detail.message
            }));

            return res.status(400).json({
                error: 'Validation Error',
                message: 'Invalid path parameters',
                details
            });
        }

        req.params = value;
        next();
    };
};

export default { validateBody, validateQuery, validateParams };
