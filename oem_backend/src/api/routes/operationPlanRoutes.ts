/**
 * Operation Plan Routes
 * Defines REST API endpoints for operation plan management
 * @swagger
 * tags:
 *   name: OperationPlans
 *   description: API for managing operation plans
 */

import { Router } from 'express';
import Joi from 'joi';
import { OperationPlanController } from '../controllers/OperationPlanController';
import { OperationPlanService } from '../../application/services/OperationPlanService';
import { OperationPlanRepository } from '../../infrastructure/persistence/mongoose/repositories/OperationPlanRepository';
import { VvnRestClient } from '../../infrastructure/http/VvnRestClient';
import { validateBody, validateQuery, validateParams } from '../middlewares/validator';
import { jwtAuthMiddleware as jwtMiddleware } from '../../infrastructure/auth/JwtMiddleware';
import { requireRole } from '../../infrastructure/auth/RbacMiddleware';
import logger from '../../shared/logger/logger';

// Validation schemas
const operationSchema = Joi.object({
  type: Joi.string().valid('LOADING', 'UNLOADING').required(),
  containerIso: Joi.string().required(),
  sequenceNumber: Joi.number().integer().min(1).required(),
  startTime: Joi.string().isoDate().required(),
  endTime: Joi.string().isoDate().required(),
  status: Joi.string().valid(
    'TO_START_NO_DELAY',
    'TO_START_DELAYED',
    'STARTED',
    'COMPLETE'
  ).required(),
  assignedCrane: Joi.string().allow(null, '').optional(),
  assignedStaff: Joi.array().items(Joi.string()).optional().default([])
});

const createOperationPlanSchema = Joi.object({
  notificationId: Joi.string().required(),
  operations: Joi.array().items(operationSchema).min(1).required(),
  delay: Joi.number().integer().min(0).optional().default(0),  // Delay in minutes for this vessel
  metadata: Joi.object({
    author: Joi.string().required(),
    authorId: Joi.string().allow('', null).optional(),
    authorEmail: Joi.string().allow('', null).optional().default('iarti@system'),
    algorithmUsed: Joi.string().required()
  }).required()
});

const updateOperationPlanSchema = Joi.object({
  operations: Joi.array().items(operationSchema).min(1).optional(),
  status: Joi.string().valid(
    'TO_START_NO_DELAY',
    'TO_START_DELAYED',
    'STARTED',
    'COMPLETE'
  ).optional(),
  reasonForChange: Joi.string().min(1).max(500).required()
    .messages({ 'any.required': 'Reason for change is required for audit purposes' }),
  authorId: Joi.string().required()
    .messages({ 'any.required': 'Author ID is required' }),
  authorEmail: Joi.string().email().required()
    .messages({ 'any.required': 'Author email is required' })
}).min(1);

const listQuerySchema = Joi.object({
  notificationId: Joi.string().optional(),
  startDate: Joi.string().pattern(/^\d{2}-\d{2}-\d{4}$/).optional(),
  endDate: Joi.string().pattern(/^\d{2}-\d{2}-\d{4}$/).optional(),
  date: Joi.string().pattern(/^\d{2}-\d{2}-\d{4}$/).optional(),
  statuses: Joi.string().optional(),
  operationType: Joi.string().valid('LOADING', 'UNLOADING').optional(),
  sortBy: Joi.string().valid('startTime', 'createdAt', 'sequenceNumber').optional(),
  sortOrder: Joi.string().valid('asc', 'desc').optional(),
  page: Joi.number().integer().min(1).optional(),
  limit: Joi.number().integer().min(1).max(100).optional()
});

const idParamSchema = Joi.object({
  id: Joi.string().pattern(/^OPL\d{7}$/).required()
});

const notificationIdParamSchema = Joi.object({
  notificationId: Joi.string().required()
});

/**
 * @swagger
 * components:
 *   schemas:
 *     Operation:
 *       type: object
 *       required:
 *         - type
 *         - containerIso
 *         - sequenceNumber
 *         - startTime
 *         - endTime
 *         - status
 *       properties:
 *         type:
 *           type: string
 *           enum: [LOADING, UNLOADING]
 *           example: LOADING
 *         containerIso:
 *           type: string
 *           example: MSKU1234567
 *         sequenceNumber:
 *           type: integer
 *           minimum: 1
 *           example: 1
 *         startTime:
 *           type: string
 *           format: date-time
 *           example: "2025-12-28T08:00:00.000Z"
 *         endTime:
 *           type: string
 *           format: date-time
 *           example: "2025-12-28T10:00:00.000Z"
 *         status:
 *           type: string
 *           enum: [TO_START_NO_DELAY, TO_START_DELAYED, STARTED, COMPLETE]
 *           example: TO_START_NO_DELAY
 *     CreateOperationPlan:
 *       type: object
 *       required:
 *         - notificationId
 *         - operations
 *         - metadata
 *       properties:
 *         notificationId:
 *           type: string
 *           example: VVN0000001
 *         operations:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/Operation'
 *         metadata:
 *           type: object
 *           required:
 *             - author
 *             - authorEmail
 *             - algorithmUsed
 *           properties:
 *             author:
 *               type: string
 *               example: test@example.com
 *             authorEmail:
 *               type: string
 *               example: user@example.com
 *             algorithmUsed:
 *               type: string
 *               example: simple
 *     OperationPlan:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           example: OPL0000001
 *         notificationId:
 *           type: string
 *           example: VVN0000001
 *         operations:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/Operation'
 *         metadata:
 *           type: object
 *           properties:
 *             creationDate:
 *               type: string
 *               format: date-time
 *             author:
 *               type: string
 *             authorEmail:
 *               type: string
 *             algorithmUsed:
 *               type: string
 *         createdAt:
 *           type: string
 *           format: date-time
 *         updatedAt:
 *           type: string
 *           format: date-time
 */

export default (app: Router) => {
  const route = Router();

  // Initialize dependencies
  const operationPlanRepo = new OperationPlanRepository();
  const vvnRestClient = new VvnRestClient(logger);
  const operationPlanService = new OperationPlanService(operationPlanRepo, logger, vvnRestClient);
  const controller = new OperationPlanController(operationPlanService);

  /**
   * @swagger
   * /api/operation-plans:
   *   post:
   *     summary: Create a new operation plan
   *     tags: [OperationPlans]
   *     security:
   *       - bearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             $ref: '#/components/schemas/CreateOperationPlan'
   *     responses:
   *       201:
   *         description: Operation plan created successfully
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/OperationPlan'
   *       400:
   *         $ref: '#/components/responses/ValidationError'
   *       401:
   *         $ref: '#/components/responses/UnauthorizedError'
   */
  route.post(
    '/',
    jwtMiddleware,
    requireRole('LOGISTICS_OPERATOR', 'ADMIN'),
    validateBody(createOperationPlanSchema),
    controller.create
  );

  /**
   * @swagger
   * /api/operation-plans:
   *   get:
   *     summary: List all operation plans with filters and pagination
   *     tags: [OperationPlans]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: query
   *         name: notificationId
   *         schema:
   *           type: string
   *         description: Filter by notification ID
   *       - in: query
   *         name: page
   *         schema:
   *           type: integer
   *           default: 1
   *         description: Page number
   *       - in: query
   *         name: limit
   *         schema:
   *           type: integer
   *           default: 20
   *         description: Items per page (max 100)
   *       - in: query
   *         name: statuses
   *         schema:
   *           type: string
   *         description: Comma-separated list of statuses (TO_START_NO_DELAY, TO_START_DELAYED, STARTED, COMPLETE)
   *       - in: query
   *         name: operationType
   *         schema:
   *           type: string
   *           enum: [LOADING, UNLOADING]
   *         description: Filter by operation type
   *     responses:
   *       200:
   *         description: List of operation plans
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 data:
   *                   type: array
   *                   items:
   *                     $ref: '#/components/schemas/OperationPlan'
   *                 pagination:
   *                   type: object
   *                   properties:
   *                     page:
   *                       type: integer
   *                     limit:
   *                       type: integer
   *                     total:
   *                       type: integer
   *                     totalPages:
   *                       type: integer
   *       401:
   *         $ref: '#/components/responses/UnauthorizedError'
   */
  route.get(
    '/',
    jwtMiddleware,
    validateQuery(listQuerySchema),
    controller.list
  );

  /**
   * @swagger
   * /api/operation-plans/notification/{notificationId}:
   *   get:
   *     summary: Get operation plan by notification ID
   *     tags: [OperationPlans]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: notificationId
   *         required: true
   *         schema:
   *           type: string
   *         description: The notification ID (e.g., VVN0000001)
   *     responses:
   *       200:
   *         description: Operation plan found
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/OperationPlan'
   *       404:
   *         $ref: '#/components/responses/NotFoundError'
   *       401:
   *         $ref: '#/components/responses/UnauthorizedError'
   */
  route.get(
    '/notification/:notificationId',
    jwtMiddleware,
    validateParams(notificationIdParamSchema),
    controller.getByNotificationId
  );

  /**
   * @swagger
   * /api/operation-plans/{id}:
   *   get:
   *     summary: Get operation plan by ID
   *     tags: [OperationPlans]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *           pattern: '^OPL\d{7}$'
   *         description: The operation plan ID (e.g., OPL0000001)
   *     responses:
   *       200:
   *         description: Operation plan found
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/OperationPlan'
   *       404:
   *         $ref: '#/components/responses/NotFoundError'
   *       401:
   *         $ref: '#/components/responses/UnauthorizedError'
   */
  route.get(
    '/:id',
    jwtMiddleware,
    validateParams(idParamSchema),
    controller.getById
  );

  /**
   * @swagger
   * /api/operation-plans/{id}:
   *   put:
   *     summary: Update an operation plan with validation (US 4.1.4)
   *     description: |
   *       Updates an operation plan with resource conflict validation.
   *       Returns warnings if crane/staff are unavailable or double-booked.
   *       Resources are validated against OperationalWindows from C# backend.
   *     tags: [OperationPlans]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *           pattern: '^OPL\d{7}$'
   *         description: The operation plan ID
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required:
   *               - reasonForChange
   *               - authorId
   *               - authorEmail
   *             properties:
   *               operations:
   *                 type: array
   *                 items:
   *                   $ref: '#/components/schemas/Operation'
   *               reasonForChange:
   *                 type: string
   *                 description: Mandatory reason for the update (audit)
   *                 example: "Rescheduled due to crane maintenance"
   *               authorId:
   *                 type: string
   *                 description: ID of the user making the change
   *                 example: "user-123"
   *               authorEmail:
   *                 type: string
   *                 format: email
   *                 description: Email of the user making the change
   *                 example: "operator@port.com"
   *     responses:
   *       200:
   *         description: Operation plan updated with validation results
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 plan:
   *                   $ref: '#/components/schemas/OperationPlan'
   *                 warnings:
   *                   type: array
   *                   description: Resource conflict warnings (CRANE_UNAVAILABLE, STAFF_UNAVAILABLE, CRANE_CONFLICT, STAFF_CONFLICT)
   *                   items:
   *                     type: object
   *                     properties:
   *                       code:
   *                         type: string
   *                         enum: [CRANE_UNAVAILABLE, STAFF_UNAVAILABLE, CRANE_CONFLICT, STAFF_CONFLICT, TIME_OVERLAP]
   *                       message:
   *                         type: string
   *                       resourceId:
   *                         type: string
   *                       operationSequence:
   *                         type: integer
   *                 auditInfo:
   *                   type: object
   *                   properties:
   *                     changeDate:
   *                       type: string
   *                       format: date-time
   *                     authorId:
   *                       type: string
   *                     reasonForChange:
   *                       type: string
   *       404:
   *         $ref: '#/components/responses/NotFoundError'
   *       401:
   *         $ref: '#/components/responses/UnauthorizedError'
   */
  route.put(
    '/:id',
    jwtMiddleware,
    requireRole('LOGISTICS_OPERATOR', 'ADMIN'),
    validateParams(idParamSchema),
    validateBody(updateOperationPlanSchema),
    controller.update
  );

  /**
   * @swagger
   * /api/operation-plans/{id}/validate:
   *   post:
   *     summary: Validate operation plan changes without saving (US 4.1.4)
   *     description: |
   *       Validates proposed operation plan changes and returns any resource conflicts.
   *       Does NOT save changes - use this before PUT to preview conflicts.
   *       Enables the validate-before-save user flow.
   *     tags: [OperationPlans]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *           pattern: '^OPL\d{7}$'
   *         description: The operation plan ID
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required:
   *               - reasonForChange
   *               - authorId
   *               - authorEmail
   *             properties:
   *               operations:
   *                 type: array
   *                 items:
   *                   $ref: '#/components/schemas/Operation'
   *               reasonForChange:
   *                 type: string
   *                 description: Reason for the update (for audit purposes)
   *               authorId:
   *                 type: string
   *                 description: ID of the user making the change
   *               authorEmail:
   *                 type: string
   *                 format: email
   *                 description: Email of the user making the change
   *     responses:
   *       200:
   *         description: Validation results (no changes saved)
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 warnings:
   *                   type: array
   *                   description: Resource conflict warnings
   *                   items:
   *                     type: object
   *                     properties:
   *                       code:
   *                         type: string
   *                         enum: [CRANE_UNAVAILABLE, STAFF_UNAVAILABLE, CRANE_CONFLICT, STAFF_CONFLICT, TIME_OVERLAP]
   *                       message:
   *                         type: string
   *                       resourceId:
   *                         type: string
   *                       operationSequence:
   *                         type: integer
   *       404:
   *         $ref: '#/components/responses/NotFoundError'
   *       401:
   *         $ref: '#/components/responses/UnauthorizedError'
   */
  route.post(
    '/:id/validate',
    jwtMiddleware,
    requireRole('LOGISTICS_OPERATOR', 'ADMIN'),
    validateParams(idParamSchema),
    validateBody(updateOperationPlanSchema),
    controller.validate
  );

  /**
   * @swagger
   * /api/operation-plans/regenerate:
   *   post:
   *     summary: Regenerate all operation plans for a specific date (US 4.1.5)
   *     description: |
   *       Deletes all existing operation plans for the specified date and generates new ones
   *       using the selected scheduling algorithm. This operation overwrites existing plans.
   *     tags: [OperationPlans]
   *     security:
   *       - bearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required:
   *               - date
   *               - algorithmType
   *             properties:
   *               date:
   *                 type: string
   *                 pattern: '^\d{2}-\d{2}-\d{4}$'
   *                 description: Target date in DD-MM-YYYY format
   *                 example: "02-01-2026"
   *               algorithmType:
   *                 type: string
   *                 enum: [automatic, simple, optimal, heuristic, genetic]
   *                 description: Scheduling algorithm to use for regeneration
   *                 example: "automatic"
   *     responses:
   *       200:
   *         description: Plans regenerated successfully
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 message:
   *                   type: string
   *                   example: "Successfully regenerated plans for 02-01-2026"
   *                 plansDeleted:
   *                   type: integer
   *                   description: Number of plans deleted
   *                   example: 5
   *                 plansCreated:
   *                   type: integer
   *                   description: Number of new plans created
   *                   example: 5
   *       400:
   *         $ref: '#/components/responses/ValidationError'
   *       401:
   *         $ref: '#/components/responses/UnauthorizedError'
   *       403:
   *         $ref: '#/components/responses/ForbiddenError'
   */
  const regenerateSchema = Joi.object({
    date: Joi.string().pattern(/^\d{2}-\d{2}-\d{4}$/).required()
      .messages({ 'string.pattern.base': 'Date must be in DD-MM-YYYY format' }),
    algorithmType: Joi.string().valid('automatic', 'simple', 'optimal', 'heuristic', 'genetic').required()
  });

  route.post(
    '/regenerate',
    jwtMiddleware,
    requireRole('LOGISTICS_OPERATOR', 'ADMIN'),
    validateBody(regenerateSchema),
    controller.regenerate
  );

  /**
   * @swagger
   * /api/operation-plans/{id}:
   *   delete:
   *     summary: Delete an operation plan
   *     tags: [OperationPlans]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *           pattern: '^OPL\d{7}$'
   *         description: The operation plan ID
   *     responses:
   *       204:
   *         description: Operation plan deleted
   *       404:
   *         $ref: '#/components/responses/NotFoundError'
   *       401:
   *         $ref: '#/components/responses/UnauthorizedError'
   */
  route.delete(
    '/:id',
    jwtMiddleware,
    requireRole('ADMIN'),
    validateParams(idParamSchema),
    controller.delete
  );

  app.use('/operation-plans', route);
};
