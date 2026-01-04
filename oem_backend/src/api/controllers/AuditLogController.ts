import { Response } from 'express';
import { AuthenticatedRequest } from '../../infrastructure/auth/JwtMiddleware';
import { AuditLogRepository } from '../../infrastructure/persistence/mongoose/repositories/AuditLogRepository';
import { VveUpdateLogRepository } from '../../infrastructure/persistence/mongoose/repositories/VveUpdateLogRepository';
import { AuditEventType } from '../../domain/entities/AuditLog';
import logger from '../../shared/logger/logger';

/**
 * Audit Log Controller
 * 
 * Provides endpoints for querying audit logs.
 * Access restricted to ADMIN and AUDITOR roles.
 */
export class AuditLogController {
  constructor(
    private auditLogRepo: AuditLogRepository,
    private vveUpdateLogRepo: VveUpdateLogRepository
  ) { }

  /**
   * Get own audit logs
   * 
   * GET /api/audit-logs/me
   * 
   * Returns audit logs for the authenticated user.
   * Available to all authenticated users.
   */
  async getOwnLogs(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({
          error: 'Unauthorized',
          message: 'User ID not found',
        });
        return;
      }

      const limit = parseInt(req.query.limit as string) || 100;
      const logs = await this.auditLogRepo.findByUserId(userId, limit);

      res.status(200).json({
        success: true,
        data: logs,
        count: logs.length,
      });
    } catch (error) {
      logger.error('Failed to get own audit logs', error as Error, {
        userId: req.user?.userId,
      });
      res.status(500).json({
        error: 'Internal Server Error',
        message: 'Failed to retrieve audit logs',
      });
    }
  }

  /**
   * Get all audit logs
   * 
   * GET /api/audit-logs
   * 
   * Returns all audit logs (paginated).
   * Restricted to ADMIN and AUDITOR roles.
   */
  async getAllLogs(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const limit = parseInt(req.query.limit as string) || 100;
      const eventType = req.query.eventType as AuditEventType | undefined;

      let logs;
      if (eventType) {
        logs = await this.auditLogRepo.findByEventType(eventType, limit);
      } else {
        logs = await this.auditLogRepo.findAll(limit);
      }

      res.status(200).json({
        success: true,
        data: logs,
        count: logs.length,
      });
    } catch (error) {
      logger.error('Failed to get all audit logs', error as Error);
      res.status(500).json({
        error: 'Internal Server Error',
        message: 'Failed to retrieve audit logs',
      });
    }
  }

  /**
   * Get audit logs by user ID
   * 
   * GET /api/audit-logs/user/:userId
   * 
   * Returns audit logs for a specific user.
   * Restricted to ADMIN and AUDITOR roles.
   */
  async getLogsByUserId(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { userId } = req.params;
      const limit = parseInt(req.query.limit as string) || 100;

      const logs = await this.auditLogRepo.findByUserId(userId, limit);

      res.status(200).json({
        success: true,
        data: logs,
        count: logs.length,
      });
    } catch (error) {
      logger.error('Failed to get audit logs by user ID', error as Error, {
        userId: req.params.userId,
      });
      res.status(500).json({
        error: 'Internal Server Error',
        message: 'Failed to retrieve audit logs',
      });
    }
  }

  /**
   * Get failed access attempts
   * 
   * GET /api/audit-logs/failed
   * 
   * Returns failed access attempts within a time period.
   * Restricted to ADMIN and AUDITOR roles.
   */
  async getFailedAttempts(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const hours = parseInt(req.query.hours as string) || 24;
      const limit = parseInt(req.query.limit as string) || 100;
      const since = new Date(Date.now() - hours * 60 * 60 * 1000);

      const logs = await this.auditLogRepo.findFailedAttempts(since, limit);

      res.status(200).json({
        success: true,
        data: logs,
        count: logs.length,
        period: `Last ${hours} hours`,
      });
    } catch (error) {
      logger.error('Failed to get failed attempts', error as Error);
      res.status(500).json({
        error: 'Internal Server Error',
        message: 'Failed to retrieve failed attempts',
      });
    }
  }

  /**
   * Get audit log statistics
   * 
   * GET /api/audit-logs/statistics
   * 
   * Returns statistics about audit logs.
   * Restricted to ADMIN and AUDITOR roles.
   */
  async getStatistics(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const hours = parseInt(req.query.hours as string) || 24;
      const since = new Date(Date.now() - hours * 60 * 60 * 1000);

      const stats = await this.auditLogRepo.getStatistics(since);

      res.status(200).json({
        success: true,
        data: stats,
        period: `Last ${hours} hours`,
      });
    } catch (error) {
      logger.error('Failed to get audit log statistics', error as Error);
      res.status(500).json({
        error: 'Internal Server Error',
        message: 'Failed to retrieve statistics',
      });
    }
  }

  /**
   * Get audit logs by resource
   * 
   * GET /api/audit-logs/resource/:resourceType/:resourceId
   * 
   * Returns audit logs for a specific resource.
   * Restricted to ADMIN and AUDITOR roles.
   */
  async getLogsByResource(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { resourceType, resourceId } = req.params;
      const limit = parseInt(req.query.limit as string) || 100;

      const logs = await this.auditLogRepo.findByResource(resourceType, resourceId, limit);

      res.status(200).json({
        success: true,
        data: logs,
        count: logs.length,
      });
    } catch (error) {
      logger.error('Failed to get audit logs by resource', error as Error, {
        resourceType: req.params.resourceType,
        resourceId: req.params.resourceId,
      });
      res.status(500).json({
        error: 'Internal Server Error',
        message: 'Failed to retrieve audit logs',
      });
    }
  }

  /**
   * Get VVE update logs
   * 
   * GET /api/audit-logs/vve-updates
   * 
   * Returns all VVE update logs.
   * Restricted to ADMIN and AUDITOR roles.
   */
  async getVveUpdateLogs(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const limit = parseInt(req.query.limit as string) || 100;

      const logs = await this.vveUpdateLogRepo.findAll(limit);

      res.status(200).json({
        success: true,
        data: logs,
        count: logs.length,
      });
    } catch (error) {
      logger.error('Failed to get VVE update logs', error as Error);
      res.status(500).json({
        error: 'Internal Server Error',
        message: 'Failed to retrieve VVE update logs',
      });
    }
  }
}
