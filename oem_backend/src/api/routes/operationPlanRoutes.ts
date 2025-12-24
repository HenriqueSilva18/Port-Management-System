/**
 * Operation Plan Routes
 * Defines REST API endpoints for operation plan management
 */

import { Router } from 'express';
import Joi from 'joi';
import { OperationPlanController } from '../controllers/OperationPlanController';
import { OperationPlanService } from '../../application/services/OperationPlanService';
import { OperationPlanRepository } from '../../infrastructure/persistence/mongoose/repositories/OperationPlanRepository';
import { validateBody, validateQuery, validateParams } from '../middlewares/validator';
import { jwtAuthMiddleware as jwtMiddleware } from '../../infrastructure/auth/JwtMiddleware';
import { requireRole } from '../../infrastructure/auth/RbacMiddleware';
import { searchOperationPlansQuerySchema } from '../validation/searchOperationPlansSchema';

import logger from '../../shared/logger/logger';
import { VvnRestClient } from '../../infrastructure/http/VvnRestClient';
import { SimpleSchedulingAlgorithm } from '../../infrastructure/scheduling/SimpleSchedulingAlgorithm';
import { OptimalSchedulingAlgorithm } from '../../infrastructure/scheduling/OptimalSchedulingAlgorithm';
import { GeneratePlanUseCase } from '../../application/services/scheduling/GeneratePlanUseCase';
import { ISchedulingAlgorithm } from '../../domain/services/ISchedulingAlgorithm';
import { AlgorithmType } from '../../domain/entities/ScheduledOperationPlan';

// Validation schemas
const plannedOperationSchema = Joi.object({
  operationId: Joi.string().required(),
  cargoType: Joi.string().required(),
  quantity: Joi.number().positive().required(),
  estimatedDuration: Joi.number().positive().required(),
  assignedResources: Joi.array().items(Joi.string()).required(),
  scheduledStart: Joi.string().isoDate().required(),
  scheduledEnd: Joi.string().isoDate().required()
});

const createOperationPlanSchema = Joi.object({
  vesselVisitId: Joi.string().required(),
  plannedOperations: Joi.array().items(plannedOperationSchema).min(1).required()
});

const updateOperationPlanSchema = Joi.object({
  vesselVisitId: Joi.string().optional(),
  plannedOperations: Joi.array().items(plannedOperationSchema).min(1).optional()
}).min(1); // At least one field must be provided

const listQuerySchema = Joi.object({
  vesselVisitId: Joi.string().optional(),
  createdAfter: Joi.string().isoDate().optional(),
  createdBefore: Joi.string().isoDate().optional(),
  page: Joi.number().integer().min(1).optional(),
  limit: Joi.number().integer().min(1).max(100).optional()
});

const idParamSchema = Joi.object({
  id: Joi.string().pattern(/^OPL\d{7}$/).required()
});

export default (app: Router) => {
  const route = Router();

  // Initialize dependencies
  // Initialize dependencies
  const operationPlanRepo = new OperationPlanRepository();
  const vvnApiClient = new VvnRestClient(logger);

  const schedulingAlgorithms = new Map<AlgorithmType, ISchedulingAlgorithm>();
  schedulingAlgorithms.set('simple', new SimpleSchedulingAlgorithm());
  schedulingAlgorithms.set('optimal', new OptimalSchedulingAlgorithm());

  const generatePlanUseCase = new GeneratePlanUseCase(
    vvnApiClient,
    schedulingAlgorithms,
    logger
  );

  const operationPlanService = new OperationPlanService(
    operationPlanRepo,
    vvnApiClient,
    generatePlanUseCase,
    logger
  );

  const controller = new OperationPlanController(operationPlanService);

  /**
   * @route   POST /api/operation-plans
   * @desc    Create a new operation plan
   * @access  Private (LOGISTICS_OPERATOR, ADMIN)
   */
  route.post(
    '/',
    jwtMiddleware,
    requireRole('LOGISTICS_OPERATOR', 'ADMIN'),
    validateBody(createOperationPlanSchema),
    controller.create
  );

  /**
   * @route   GET /api/operation-plans
   * @desc    List all operation plans with filters and pagination
   * @access  Private (All authenticated users)
   */
  route.get(
    '/',
    jwtMiddleware,
    validateQuery(searchOperationPlansQuerySchema),
    controller.list
  );

  /**
   * @route   GET /api/operation-plans/missing
   * @desc    Get missing operation plans for a specific date
   * @access  Private (LOGISTICS_OPERATOR, ADMIN)
   * NOTE: Must be defined BEFORE /:id route to prevent "missing" from being treated as an ID
   */
  route.get(
    '/missing',
    jwtMiddleware,
    requireRole('LOGISTICS_OPERATOR', 'ADMIN'),
    controller.getMissing
  );

  /**
   * @route   POST /api/operation-plans/regenerate
   * @desc    Regenerate operation plans for a specific date
   * @access  Private (LOGISTICS_OPERATOR, ADMIN)
   * NOTE: Must be defined BEFORE /:id route to prevent "regenerate" from being treated as an ID
   */
  route.post(
    '/regenerate',
    jwtMiddleware,
    requireRole('LOGISTICS_OPERATOR', 'ADMIN'),
    controller.regenerate
  );

  /**
   * @route   GET /api/operation-plans/:id
   * @desc    Get operation plan by ID
   * @access  Private (All authenticated users)
   */
  route.get(
    '/:id',
    jwtMiddleware,
    validateParams(idParamSchema),
    controller.getById
  );

  /**
   * @route   PUT /api/operation-plans/:id
   * @desc    Update an operation plan
   * @access  Private (LOGISTICS_OPERATOR, ADMIN)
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
   * @route   DELETE /api/operation-plans/:id
   * @desc    Delete an operation plan
   * @access  Private (ADMIN)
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
