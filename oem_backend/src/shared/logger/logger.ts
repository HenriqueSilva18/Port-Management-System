import winston from 'winston';
import config from '@config/index';

/**
 * Custom log format with timestamp, correlation ID, and context
 */
const customFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.splat(),
  winston.format.json()
);

/**
 * Simple format for development (colorized and readable)
 */
const simpleFormat = winston.format.combine(
  winston.format.colorize(),
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.printf(({ timestamp, level, message, correlationId, context, ...meta }) => {
    let log = `${timestamp} [${level}]`;
    
    if (correlationId) {
      log += ` [${correlationId}]`;
    }
    
    if (context) {
      log += ` [${context}]`;
    }
    
    log += `: ${message}`;
    
    // Add metadata if present
    if (Object.keys(meta).length > 0) {
      log += ` ${JSON.stringify(meta)}`;
    }
    
    return log;
  })
);

/**
 * Create Winston logger instance
 */
const logger = winston.createLogger({
  level: config.logging.level,
  format: config.logging.format === 'json' ? customFormat : simpleFormat,
  defaultMeta: { service: 'oem-backend' },
  transports: [
    // Console transport
    new winston.transports.Console({
      format: config.logging.colorize 
        ? winston.format.combine(winston.format.colorize(), simpleFormat)
        : customFormat,
    }),
    
    // File transport for errors
    new winston.transports.File({
      filename: 'logs/error.log',
      level: 'error',
      format: customFormat,
    }),
    
    // File transport for all logs
    new winston.transports.File({
      filename: 'logs/combined.log',
      format: customFormat,
    }),
  ],
  // Handle uncaught exceptions and rejections
  exceptionHandlers: [
    new winston.transports.File({ filename: 'logs/exceptions.log' }),
  ],
  rejectionHandlers: [
    new winston.transports.File({ filename: 'logs/rejections.log' }),
  ],
});

/**
 * Logger interface with context support
 */
export interface LoggerContext {
  correlationId?: string;
  userId?: string;
  context?: string;
  [key: string]: any;
}

/**
 * Enhanced logger with context support
 */
class Logger {
  private logger: winston.Logger;

  constructor(logger: winston.Logger) {
    this.logger = logger;
  }

  /**
   * Log info message
   */
  info(message: string, context?: LoggerContext): void {
    this.logger.info(message, context);
  }

  /**
   * Log warning message
   */
  warn(message: string, context?: LoggerContext): void {
    this.logger.warn(message, context);
  }

  /**
   * Log error message
   */
  error(message: string, error?: Error, context?: LoggerContext): void {
    this.logger.error(message, {
      ...context,
      error: error ? {
        message: error.message,
        stack: error.stack,
        name: error.name,
      } : undefined,
    });
  }

  /**
   * Log debug message
   */
  debug(message: string, context?: LoggerContext): void {
    this.logger.debug(message, context);
  }

  /**
   * Create child logger with default context
   */
  child(defaultContext: LoggerContext): Logger {
    const childLogger = this.logger.child(defaultContext);
    return new Logger(childLogger);
  }

  /**
   * Log HTTP request
   */
  logRequest(method: string, path: string, statusCode: number, duration: number, context?: LoggerContext): void {
    this.info(`${method} ${path} ${statusCode} - ${duration}ms`, {
      ...context,
      method,
      path,
      statusCode,
      duration,
      type: 'http-request',
    });
  }

  /**
   * Log database operation
   */
  logDatabaseOperation(operation: string, collection: string, duration: number, context?: LoggerContext): void {
    this.debug(`DB ${operation} on ${collection} - ${duration}ms`, {
      ...context,
      operation,
      collection,
      duration,
      type: 'database-operation',
    });
  }

  /**
   * Log authentication event
   */
  logAuth(event: string, userId?: string, success: boolean = true, context?: LoggerContext): void {
    const level = success ? 'info' : 'warn';
    this.logger.log(level, `Auth: ${event}`, {
      ...context,
      userId,
      success,
      type: 'authentication',
    });
  }

  /**
   * Log business rule violation
   */
  logBusinessRuleViolation(rule: string, details: string, context?: LoggerContext): void {
    this.warn(`Business rule violation: ${rule} - ${details}`, {
      ...context,
      rule,
      details,
      type: 'business-rule-violation',
    });
  }
}

// Export singleton instance
export default new Logger(logger);

// Export Logger class for creating child loggers
export { Logger };
