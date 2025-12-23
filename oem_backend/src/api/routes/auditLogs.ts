import { Router } from 'express';
import { Container } from 'inversify';
import { AuditLogController } from '../controllers/AuditLogController';
import { jwtAuthMiddleware } from '../../infrastructure/auth/JwtMiddleware';
import { requireRole } from '../../infrastructure/auth/RbacMiddleware';

/**
 * Audit Log Routes
 * 
 * Provides endpoints for querying audit logs.
 * 
 * Routes:
 * - GET /api/audit-logs/me - Get own audit logs (authenticated users)
 * - GET /api/audit-logs - Get all audit logs (ADMIN, AUDITOR)
 * - GET /api/audit-logs/user/:userId - Get logs by user (ADMIN, AUDITOR)
 * - GET /api/audit-logs/failed - Get failed attempts (ADMIN, AUDITOR)
 * - GET /api/audit-logs/statistics - Get statistics (ADMIN, AUDITOR)
 * - GET /api/audit-logs/resource/:resourceType/:resourceId - Get logs by resource (ADMIN, AUDITOR)
 */
export default (container: Container): Router => {
  const router = Router();
  const controller = container.get<AuditLogController>(AuditLogController);

  /**
   * @swagger
   * /api/audit-logs/me:
   *   get:
   *     summary: Get own audit logs
   *     description: Returns audit logs for the authenticated user
   *     tags: [Audit Logs]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: query
   *         name: limit
   *         schema:
   *           type: integer
   *           default: 100
   *         description: Maximum number of logs to return
   *     responses:
   *       200:
   *         description: Audit logs retrieved successfully
   *       401:
   *         description: Unauthorized
   */
  router.get(
    '/me',
    jwtAuthMiddleware,
    (req, res) => controller.getOwnLogs(req, res)
  );

  /**
   * @swagger
   * /api/audit-logs:
   *   get:
   *     summary: Get all audit logs
   *     description: Returns all audit logs (restricted to ADMIN and AUDITOR)
   *     tags: [Audit Logs]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: query
   *         name: limit
   *         schema:
   *           type: integer
   *           default: 100
   *       - in: query
   *         name: eventType
   *         schema:
   *           type: string
   *           enum: [login_success, login_failure, logout, access_attempt, access_denied]
   *     responses:
   *       200:
   *         description: Audit logs retrieved successfully
   *       403:
   *         description: Forbidden - Insufficient permissions
   */
  router.get(
    '/',
    jwtAuthMiddleware,
    requireRole('ADMIN', 'AUDITOR'),
    (req, res) => controller.getAllLogs(req, res)
  );

  /**
   * @swagger
   * /api/audit-logs/user/{userId}:
   *   get:
   *     summary: Get audit logs by user ID
   *     description: Returns audit logs for a specific user (restricted to ADMIN and AUDITOR)
   *     tags: [Audit Logs]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: userId
   *         required: true
   *         schema:
   *           type: string
   *       - in: query
   *         name: limit
   *         schema:
   *           type: integer
   *           default: 100
   *     responses:
   *       200:
   *         description: Audit logs retrieved successfully
   *       403:
   *         description: Forbidden
   */
  router.get(
    '/user/:userId',
    jwtAuthMiddleware,
    requireRole('ADMIN', 'AUDITOR'),
    (req, res) => controller.getLogsByUserId(req, res)
  );

  /**
   * @swagger
   * /api/audit-logs/failed:
   *   get:
   *     summary: Get failed access attempts
   *     description: Returns failed access attempts (restricted to ADMIN and AUDITOR)
   *     tags: [Audit Logs]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: query
   *         name: hours
   *         schema:
   *           type: integer
   *           default: 24
   *       - in: query
   *         name: limit
   *         schema:
   *           type: integer
   *           default: 100
   *     responses:
   *       200:
   *         description: Failed attempts retrieved successfully
   *       403:
   *         description: Forbidden
   */
  router.get(
    '/failed',
    jwtAuthMiddleware,
    requireRole('ADMIN', 'AUDITOR'),
    (req, res) => controller.getFailedAttempts(req, res)
  );

  /**
   * @swagger
   * /api/audit-logs/statistics:
   *   get:
   *     summary: Get audit log statistics
   *     description: Returns statistics about audit logs (restricted to ADMIN and AUDITOR)
   *     tags: [Audit Logs]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: query
   *         name: hours
   *         schema:
   *           type: integer
   *           default: 24
   *     responses:
   *       200:
   *         description: Statistics retrieved successfully
   *       403:
   *         description: Forbidden
   */
  router.get(
    '/statistics',
    jwtAuthMiddleware,
    requireRole('ADMIN', 'AUDITOR'),
    (req, res) => controller.getStatistics(req, res)
  );

  /**
   * @swagger
   * /api/audit-logs/resource/{resourceType}/{resourceId}:
   *   get:
   *     summary: Get audit logs by resource
   *     description: Returns audit logs for a specific resource (restricted to ADMIN and AUDITOR)
   *     tags: [Audit Logs]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: resourceType
   *         required: true
   *         schema:
   *           type: string
   *       - in: path
   *         name: resourceId
   *         required: true
   *         schema:
   *           type: string
   *       - in: query
   *         name: limit
   *         schema:
   *           type: integer
   *           default: 100
   *     responses:
   *       200:
   *         description: Audit logs retrieved successfully
   *       403:
   *         description: Forbidden
   */
  router.get(
    '/resource/:resourceType/:resourceId',
    jwtAuthMiddleware,
    requireRole('ADMIN', 'AUDITOR'),
    (req, res) => controller.getLogsByResource(req, res)
  );

  return router;
};
