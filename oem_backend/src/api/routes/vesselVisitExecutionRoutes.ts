/**
 * Vessel Visit Execution Routes
 * Defines REST API endpoints for vessel visit execution management
 */

import { Router } from 'express';
import Joi from 'joi';
import { VesselVisitExecutionController } from '../controllers/VesselVisitExecutionController';
import { VesselVisitExecutionService } from '../../application/services/VesselVisitExecutionService';
import { VesselVisitExecutionRepository } from '../../infrastructure/persistence/mongoose/repositories/VesselVisitExecutionRepository';
import { OperationPlanRepository } from '../../infrastructure/persistence/mongoose/repositories/OperationPlanRepository';
import { VveUpdateLogRepository } from '../../infrastructure/persistence/mongoose/repositories/VveUpdateLogRepository';
import { validateBody, validateQuery, validateParams } from '../middlewares/validator';
import { jwtAuthMiddleware as jwtMiddleware } from '../../infrastructure/auth/JwtMiddleware';
import { requireRole } from '../../infrastructure/auth/RbacMiddleware';
import logger from '../../shared/logger/logger';

// Validation schemas
const executedOperationSchema = Joi.object({
  operationId: Joi.string().required(),
  cargoType: Joi.string().required(),
  quantity: Joi.number().positive().required(),
  actualDuration: Joi.number().positive().required(),
  resourcesUsed: Joi.array().items(Joi.string()).required(),
  actualStart: Joi.string().isoDate().required(),
  actualEnd: Joi.string().isoDate().required(),
  status: Joi.string().valid('STARTED', 'COMPLETED', 'DELAYED').optional(),
  plannedOperationSequence: Joi.number().optional()
});

const createVesselVisitExecutionSchema = Joi.object({
  vesselId: Joi.string().required(),
  notificationId: Joi.string().optional(),
  operationPlanId: Joi.string().pattern(/^OPL\d{7}$/).optional(),
  actualArrival: Joi.string().isoDate().required(),
  actualDeparture: Joi.string().isoDate().optional(),
  actualDockId: Joi.string().optional(),
  expectedArrival: Joi.string().isoDate().optional(),
  expectedDeparture: Joi.string().isoDate().optional(),
  executedOperations: Joi.array().items(executedOperationSchema).optional(),
  status: Joi.string().valid('IN_PROGRESS', 'COMPLETED', 'CANCELLED').optional()
});

const updateVesselVisitExecutionSchema = Joi.object({
  actualArrival: Joi.string().isoDate().optional(),
  actualDeparture: Joi.string().isoDate().optional(),
  executedOperations: Joi.array().items(executedOperationSchema).optional(),
  status: Joi.string().valid('IN_PROGRESS', 'COMPLETED', 'CANCELLED').optional()
}).min(1); // At least one field must be provided

const recordArrivalSchema = Joi.object({
  arrivalTime: Joi.string().isoDate().required()
});

const recordDepartureSchema = Joi.object({
  departureTime: Joi.string().isoDate().required()
});

const completeVesselVisitExecutionSchema = Joi.object({
  unberthTime: Joi.string().isoDate().required(),
  departureTime: Joi.string().isoDate().required()
});

const recordBerthSchema = Joi.object({
  arrivalTime: Joi.string().isoDate().required(),
  dockId: Joi.string().required()
});

const updateExecutedOperationsSchema = Joi.object({
  executedOperations: Joi.array().items(executedOperationSchema).required(),
  operatorId: Joi.string().required(),
  operatorEmail: Joi.string().email().required()
});

const listQuerySchema = Joi.object({
  vesselId: Joi.string().optional(),
  operationPlanId: Joi.string().pattern(/^OPL\d{7}$/).optional(),
  status: Joi.string().valid('IN_PROGRESS', 'COMPLETED', 'CANCELLED').optional(),
  arrivalAfter: Joi.string().isoDate().optional(),
  arrivalBefore: Joi.string().isoDate().optional(),
  page: Joi.number().integer().min(1).optional(),
  limit: Joi.number().integer().min(1).max(100).optional()
});

const idParamSchema = Joi.object({
  id: Joi.string().pattern(/^VVE\d{7}$/).required()
});

export default (app: Router) => {
  const route = Router();

  // Initialize dependencies
  const vveRepo = new VesselVisitExecutionRepository();
  const operationPlanRepo = new OperationPlanRepository();
  const vveUpdateLogRepo = new VveUpdateLogRepository();
  const vveService = new VesselVisitExecutionService(vveRepo, operationPlanRepo, vveUpdateLogRepo, logger);
  const controller = new VesselVisitExecutionController(vveService);

  /**
   * @route   POST /api/vessel-visit-executions
   * @desc    Create a new vessel visit execution
   * @access  Private (LOGISTICS_OPERATOR, ADMIN)
   */
  route.post(
    '/',
    jwtMiddleware,
    requireRole('LOGISTICS_OPERATOR', 'ADMIN'),
    validateBody(createVesselVisitExecutionSchema),
    controller.create
  );

  /**
   * @route   GET /api/vessel-visit-executions
   * @desc    List all vessel visit executions with filters and pagination
   * @access  Private (LOGISTICS_OPERATOR, ADMIN)
   */
  route.get(
    '/',
    jwtMiddleware,
    requireRole('LOGISTICS_OPERATOR', 'ADMIN'),
    validateQuery(listQuerySchema),
    controller.list
  );

  /**
   * @route   GET /api/vessel-visit-executions/check-notification/:notificationId
   * @desc    Check if VVE exists for notification
   * @access  Private (LOGISTICS_OPERATOR, ADMIN)
   * NOTE: This route MUST be before /:id routes to avoid being caught by the :id param
   */
  route.get(
    '/check-notification/:notificationId',
    jwtMiddleware,
    requireRole('LOGISTICS_OPERATOR', 'ADMIN'),
    controller.checkNotificationVve
  );

  /**
   * @route   GET /api/vessel-visit-executions/:id
   * @desc    Get vessel visit execution by ID
   * @access  Private (LOGISTICS_OPERATOR, ADMIN)
   */
  route.get(
    '/:id',
    jwtMiddleware,
    requireRole('LOGISTICS_OPERATOR', 'ADMIN'),
    validateParams(idParamSchema),
    controller.getById
  );

  /**
   * @route   PUT /api/vessel-visit-executions/:id
   * @desc    Update a vessel visit execution
   * @access  Private (LOGISTICS_OPERATOR, ADMIN)
   */
  route.put(
    '/:id',
    jwtMiddleware,
    requireRole('LOGISTICS_OPERATOR', 'ADMIN'),
    validateParams(idParamSchema),
    validateBody(updateVesselVisitExecutionSchema),
    controller.update
  );

  /**
   * @route   POST /api/vessel-visit-executions/:id/arrival
   * @desc    Record arrival time
   * @access  Private (LOGISTICS_OPERATOR, ADMIN)
   */
  route.post(
    '/:id/arrival',
    jwtMiddleware,
    requireRole('LOGISTICS_OPERATOR', 'ADMIN'),
    validateParams(idParamSchema),
    validateBody(recordArrivalSchema),
    controller.recordArrival
  );

  /**
   * @route   POST /api/vessel-visit-executions/:id/departure
   * @desc    Record departure time
   * @access  Private (LOGISTICS_OPERATOR, ADMIN)
   */
  route.post(
    '/:id/departure',
    jwtMiddleware,
    requireRole('LOGISTICS_OPERATOR', 'ADMIN'),
    validateParams(idParamSchema),
    validateBody(recordDepartureSchema),
    controller.recordDeparture
  );

  /**
   * @route   POST /api/vessel-visit-executions/:id/complete
   * @desc    Mark VVE as completed
   * @access  Private (LOGISTICS_OPERATOR, ADMIN)
   */
  route.post(
    '/:id/complete',
    jwtMiddleware,
    requireRole('LOGISTICS_OPERATOR', 'ADMIN'),
    validateParams(idParamSchema),
    validateBody(completeVesselVisitExecutionSchema),
    controller.complete
  );

  /**
   * @route   GET /api/vessel-visit-executions/:id/compare-plan
   * @desc    Compare execution with operation plan
   * @access  Private (LOGISTICS_OPERATOR, ADMIN)
   */
  route.get(
    '/:id/compare-plan',
    jwtMiddleware,
    requireRole('LOGISTICS_OPERATOR', 'ADMIN'),
    validateParams(idParamSchema),
    controller.compareWithPlan
  );

  /**
   * @route   PATCH /api/vessel-visit-executions/:id/berth-dock
   * @desc    Record berth time and dock (US 4.1.8)
   * @access  Private (LOGISTICS_OPERATOR, ADMIN)
   */
  route.patch(
    '/:id/berth-dock',
    jwtMiddleware,
    requireRole('LOGISTICS_OPERATOR', 'ADMIN'),
    validateParams(idParamSchema),
    validateBody(recordBerthSchema),
    controller.recordBerth
  );

  /**
   * @route   PATCH /api/vessel-visit-executions/:id/operations
   * @desc    Update executed operations (US 4.1.9)
   * @access  Private (LOGISTICS_OPERATOR, ADMIN)
   */
  route.patch(
    '/:id/operations',
    jwtMiddleware,
    requireRole('LOGISTICS_OPERATOR', 'ADMIN'),
    validateParams(idParamSchema),
    validateBody(updateExecutedOperationsSchema),
    controller.updateOperations
  );

  /**
   * @route   GET /api/vessel-visit-executions/:id/update-logs
   * @desc    Get update logs for a VVE (US 4.1.8)
   * @access  Private (LOGISTICS_OPERATOR, ADMIN)
   */
  route.get(
    '/:id/update-logs',
    jwtMiddleware,
    requireRole('LOGISTICS_OPERATOR', 'ADMIN'),
    validateParams(idParamSchema),
    controller.getUpdateLogs
  );

  /**
   * @route   DELETE /api/vessel-visit-executions/:id
   * @desc    Delete a vessel visit execution
   * @access  Private (ADMIN only)
   */
  route.delete(
    '/:id',
    jwtMiddleware,
    requireRole('ADMIN'),
    validateParams(idParamSchema),
    controller.delete
  );

  app.use('/vessel-visit-executions', route);
};
