import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../../infrastructure/auth/JwtMiddleware';
import { AuditLogRepository } from '../../infrastructure/persistence/mongoose/repositories/AuditLogRepository';
import { AuditEventType } from '../../domain/entities/AuditLog';
import logger from '../../shared/logger/logger';

/**
 * Audit Logger Middleware
 * 
 * Logs all access attempts (successful and failed) for security monitoring and compliance.
 * Implements GDPR Article 32 requirements for security of processing.
 * 
 * Features:
 * - Logs all HTTP requests with user context
 * - Captures successful and failed access attempts
 * - Records metadata (IP, user agent, timestamps)
 * - Never fails the request if logging fails
 * 
 * @param auditLogRepo - Audit log repository instance
 * @returns Express middleware function
 */
export const auditLoggerMiddleware = (auditLogRepo: AuditLogRepository) => {
  return async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const startTime = Date.now();

    // Capture original send function
    const originalSend = res.send;
    let responseBody: any;

    // Override send to capture response
    res.send = function (data: any): Response {
      responseBody = data;
      res.send = originalSend;
      return originalSend.call(this, data);
    };

    // Capture response finish event
    res.on('finish', async () => {
      try {
        const responseTime = Date.now() - startTime;
        const statusCode = res.statusCode;
        const isSuccess = statusCode < 400;

        // Extract resource information from path
        const pathParts = req.path.split('/').filter(Boolean);
        const resourceType = pathParts[1]; // e.g., /api/vessels -> vessels
        const resourceId = pathParts[2]; // e.g., /api/vessels/123 -> 123

        // Determine event type
        let eventType: AuditEventType;
        if (req.path.includes('/auth/login')) {
          eventType = isSuccess ? AuditEventType.LOGIN_SUCCESS : AuditEventType.LOGIN_FAILURE;
        } else if (req.path.includes('/auth/logout')) {
          eventType = AuditEventType.LOGOUT;
        } else if (!isSuccess && statusCode === 403) {
          eventType = AuditEventType.ACCESS_DENIED;
        } else if (req.method === 'POST') {
          eventType = AuditEventType.RESOURCE_CREATED;
        } else if (req.method === 'PUT' || req.method === 'PATCH') {
          eventType = AuditEventType.RESOURCE_UPDATED;
        } else if (req.method === 'DELETE') {
          eventType = AuditEventType.RESOURCE_DELETED;
        } else {
          eventType = AuditEventType.ACCESS_ATTEMPT;
        }

        // Extract failure reason from response
        let failureReason: string | undefined;
        if (!isSuccess) {
          try {
            const parsedBody = typeof responseBody === 'string' 
              ? JSON.parse(responseBody) 
              : responseBody;
            failureReason = parsedBody?.message || parsedBody?.error || `HTTP ${statusCode}`;
          } catch {
            failureReason = `HTTP ${statusCode}`;
          }
        }

        // Create audit log entry
        await auditLogRepo.create({
          eventType,
          userId: req.user?.userId,
          username: req.user?.email,
          role: req.user?.roles?.[0], // Primary role
          action: req.method,
          resourceType,
          resourceId,
          result: isSuccess ? 'success' : 'failure',
          failureReason,
          ipAddress: req.ip || req.socket.remoteAddress,
          userAgent: req.get('user-agent'),
          sessionId: (req as any).sessionID,
          requestId: (req as any).id,
          metadata: {
            path: req.path,
            method: req.method,
            query: req.query,
            statusCode,
            responseTime,
          },
        });

        logger.debug('Audit log created', {
          userId: req.user?.userId,
          action: req.method,
          path: req.path,
          statusCode,
          responseTime,
        });
      } catch (error) {
        // Never fail the request if audit logging fails
        logger.error('Failed to create audit log', error as Error, {
          path: req.path,
          method: req.method,
        });
      }
    });

    next();
  };
};

/**
 * Log authentication attempt
 * 
 * Utility function to log authentication attempts (login/logout).
 * Can be called directly from authentication handlers.
 * 
 * @param auditLogRepo - Audit log repository
 * @param data - Authentication attempt data
 */
export const logAuthAttempt = async (
  auditLogRepo: AuditLogRepository,
  data: {
    eventType: AuditEventType.LOGIN_SUCCESS | AuditEventType.LOGIN_FAILURE | AuditEventType.LOGOUT;
    userId?: string;
    username: string;
    role?: string;
    result: 'success' | 'failure';
    failureReason?: string;
    ipAddress?: string;
    userAgent?: string;
    sessionId?: string;
    metadata?: Record<string, any>;
  }
): Promise<void> => {
  try {
    await auditLogRepo.create({
      eventType: data.eventType,
      userId: data.userId,
      username: data.username,
      role: data.role,
      action: data.eventType === AuditEventType.LOGOUT ? 'logout' : 'login',
      result: data.result,
      failureReason: data.failureReason,
      ipAddress: data.ipAddress,
      userAgent: data.userAgent,
      sessionId: data.sessionId,
      metadata: data.metadata,
    });
  } catch (error) {
    logger.error('Failed to log auth attempt', error as Error, { username: data.username });
  }
};

/**
 * Log permission change
 * 
 * Utility function to log permission/role changes.
 * Should be called when user roles or permissions are modified.
 * 
 * @param auditLogRepo - Audit log repository
 * @param data - Permission change data
 */
export const logPermissionChange = async (
  auditLogRepo: AuditLogRepository,
  data: {
    adminId: string;
    adminUsername: string;
    targetUserId: string;
    targetUsername: string;
    permissionChanged: string;
    oldValue?: string;
    newValue?: string;
    ipAddress?: string;
  }
): Promise<void> => {
  try {
    await auditLogRepo.create({
      eventType: AuditEventType.PERMISSION_CHANGE,
      userId: data.adminId,
      username: data.adminUsername,
      action: 'permission_change',
      resourceType: 'user',
      resourceId: data.targetUserId,
      result: 'success',
      ipAddress: data.ipAddress,
      metadata: {
        targetUsername: data.targetUsername,
        permissionChanged: data.permissionChanged,
        oldValue: data.oldValue,
        newValue: data.newValue,
      },
    });
  } catch (error) {
    logger.error('Failed to log permission change', error as Error, {
      adminId: data.adminId,
      targetUserId: data.targetUserId,
    });
  }
};
