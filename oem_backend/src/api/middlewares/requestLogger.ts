import { Request, Response, NextFunction } from 'express';
import logger from '../../shared/logger/logger';
import { v4 as uuidv4 } from 'uuid';

// Extend Express Request type to include correlationId
declare global {
    namespace Express {
        interface Request {
            correlationId?: string;
            startTime?: number;
        }
    }
}

/**
 * Middleware to log HTTP requests
 * Logs method, path, status code, and duration
 * Includes correlation ID for request tracking
 */
export const requestLogger = (req: Request, res: Response, next: NextFunction) => {
    // Generate or use existing correlation ID
    const correlationId = (req.headers['x-correlation-id'] as string) || uuidv4();
    req.correlationId = correlationId;
    req.startTime = Date.now();

    // Log incoming request
    logger.info('Incoming request', {
        correlationId,
        method: req.method,
        path: req.path,
        query: req.query,
        ip: req.ip,
        userAgent: req.get('user-agent')
    });

    // Capture response finish event
    const originalSend = res.send;
    res.send = function (data: any): Response {
        res.send = originalSend;
        
        const duration = Date.now() - (req.startTime || Date.now());
        
        // Log response
        logger.info('Request completed', {
            correlationId,
            method: req.method,
            path: req.path,
            statusCode: res.statusCode,
            duration: `${duration}ms`
        });

        return originalSend.call(this, data);
    };

    next();
};

export default requestLogger;
