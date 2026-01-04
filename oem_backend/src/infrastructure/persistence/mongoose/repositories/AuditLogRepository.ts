import { injectable } from 'inversify';
import { AuditLog, CreateAuditLogData, AuditEventType } from '../../../../domain/entities/AuditLog';
import { AuditLogModel } from '../schemas/AuditLogSchema';
import logger from '../../../../shared/logger/logger';

/**
 * Audit Log Repository
 * 
 * Handles persistence of audit logs to MongoDB.
 * Implements fail-safe logging - never throws errors to avoid breaking application flow.
 */
@injectable()
export class AuditLogRepository {
  /**
   * Create a new audit log entry
   * 
   * @param data - Audit log data
   * @returns Created audit log or null if failed
   */
  async create(data: CreateAuditLogData): Promise<AuditLog | null> {
    try {
      const auditLog = new AuditLogModel({
        ...data,
        timestamp: new Date(),
        createdAt: new Date(),
      });

      const saved = await auditLog.save();

      return {
        id: saved._id.toString(),
        timestamp: saved.timestamp,
        eventType: saved.eventType,
        userId: saved.userId,
        username: saved.username,
        role: saved.role,
        action: saved.action,
        resourceType: saved.resourceType,
        resourceId: saved.resourceId,
        result: saved.result,
        failureReason: saved.failureReason,
        ipAddress: saved.ipAddress,
        userAgent: saved.userAgent,
        sessionId: saved.sessionId,
        requestId: saved.requestId,
        metadata: saved.metadata,
        createdAt: saved.createdAt,
      };
    } catch (error) {
      // Never throw - logging failures should not break the application
      logger.error('Failed to create audit log', error as Error, { data });
      return null;
    }
  }

  /**
   * Find all audit logs
   * 
   * @param limit - Maximum number of results
   * @returns Array of audit logs
   */
  async findAll(limit: number = 100): Promise<AuditLog[]> {
    try {
      const logs = await AuditLogModel
        .find({})
        .sort({ timestamp: -1 })
        .limit(limit)
        .lean();

      return logs.map(this.mapToEntity);
    } catch (error) {
      logger.error('Failed to find all audit logs', error as Error);
      return [];
    }
  }

  /**
   * Find audit logs by user ID
   * 
   * @param userId - User ID
   * @param limit - Maximum number of results
   * @returns Array of audit logs
   */
  async findByUserId(userId: string, limit: number = 100): Promise<AuditLog[]> {
    try {
      const logs = await AuditLogModel
        .find({ userId })
        .sort({ timestamp: -1 })
        .limit(limit)
        .lean();

      return logs.map(this.mapToEntity);
    } catch (error) {
      logger.error('Failed to find audit logs by user ID', error as Error, { userId });
      return [];
    }
  }

  /**
   * Find audit logs by event type
   * 
   * @param eventType - Event type
   * @param limit - Maximum number of results
   * @returns Array of audit logs
   */
  async findByEventType(eventType: AuditEventType, limit: number = 100): Promise<AuditLog[]> {
    try {
      const logs = await AuditLogModel
        .find({ eventType })
        .sort({ timestamp: -1 })
        .limit(limit)
        .lean();

      return logs.map(this.mapToEntity);
    } catch (error) {
      logger.error('Failed to find audit logs by event type', error as Error, { eventType });
      return [];
    }
  }

  /**
   * Find failed access attempts
   * 
   * @param since - Start date
   * @param limit - Maximum number of results
   * @returns Array of audit logs
   */
  async findFailedAttempts(since: Date, limit: number = 100): Promise<AuditLog[]> {
    try {
      const logs = await AuditLogModel
        .find({
          result: 'failure',
          timestamp: { $gte: since },
        })
        .sort({ timestamp: -1 })
        .limit(limit)
        .lean();

      return logs.map(this.mapToEntity);
    } catch (error) {
      logger.error('Failed to find failed attempts', error as Error, { since });
      return [];
    }
  }

  /**
   * Find audit logs by resource
   * 
   * @param resourceType - Resource type
   * @param resourceId - Resource ID
   * @param limit - Maximum number of results
   * @returns Array of audit logs
   */
  async findByResource(
    resourceType: string,
    resourceId: string,
    limit: number = 100
  ): Promise<AuditLog[]> {
    try {
      const logs = await AuditLogModel
        .find({ resourceType, resourceId })
        .sort({ timestamp: -1 })
        .limit(limit)
        .lean();

      return logs.map(this.mapToEntity);
    } catch (error) {
      logger.error('Failed to find audit logs by resource', error as Error, {
        resourceType,
        resourceId,
      });
      return [];
    }
  }

  /**
   * Get audit log statistics
   * 
   * @param since - Start date
   * @returns Statistics object
   */
  async getStatistics(since: Date): Promise<{
    totalAttempts: number;
    successfulAttempts: number;
    failedAttempts: number;
    uniqueUsers: number;
    topFailureReasons: Array<{ reason: string; count: number }>;
  }> {
    try {
      const [total, successful, failed, users, reasons] = await Promise.all([
        // Total attempts
        AuditLogModel.countDocuments({ timestamp: { $gte: since } }),

        // Successful attempts
        AuditLogModel.countDocuments({
          timestamp: { $gte: since },
          result: 'success',
        }),

        // Failed attempts
        AuditLogModel.countDocuments({
          timestamp: { $gte: since },
          result: 'failure',
        }),

        // Unique users
        AuditLogModel.distinct('userId', { timestamp: { $gte: since } }),

        // Top failure reasons
        AuditLogModel.aggregate([
          {
            $match: {
              timestamp: { $gte: since },
              result: 'failure',
              failureReason: { $exists: true, $ne: null },
            },
          },
          {
            $group: {
              _id: '$failureReason',
              count: { $sum: 1 },
            },
          },
          {
            $sort: { count: -1 },
          },
          {
            $limit: 10,
          },
          {
            $project: {
              _id: 0,
              reason: '$_id',
              count: 1,
            },
          },
        ]),
      ]);

      return {
        totalAttempts: total,
        successfulAttempts: successful,
        failedAttempts: failed,
        uniqueUsers: users.length,
        topFailureReasons: reasons,
      };
    } catch (error) {
      logger.error('Failed to get audit log statistics', error as Error, { since });
      return {
        totalAttempts: 0,
        successfulAttempts: 0,
        failedAttempts: 0,
        uniqueUsers: 0,
        topFailureReasons: [],
      };
    }
  }

  /**
   * Map MongoDB document to domain entity
   */
  private mapToEntity(doc: any): AuditLog {
    return {
      id: doc._id.toString(),
      timestamp: doc.timestamp,
      eventType: doc.eventType,
      userId: doc.userId,
      username: doc.username,
      role: doc.role,
      action: doc.action,
      resourceType: doc.resourceType,
      resourceId: doc.resourceId,
      result: doc.result,
      failureReason: doc.failureReason,
      ipAddress: doc.ipAddress,
      userAgent: doc.userAgent,
      sessionId: doc.sessionId,
      requestId: doc.requestId,
      metadata: doc.metadata,
      createdAt: doc.createdAt,
    };
  }
}
