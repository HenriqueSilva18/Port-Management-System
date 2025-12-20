/**
 * Complementary Task Routes
 * Defines REST API endpoints for complementary task management
 */

import { Router } from 'express';
import Joi from 'joi';
import { ComplementaryTaskController } from '../controllers/ComplementaryTaskController';
import { ComplementaryTaskService } from '../../application/services/ComplementaryTaskService';
import { ComplementaryTaskRepository } from '../../infrastructure/persistence/mongoose/repositories/ComplementaryTaskRepository';
import { VesselVisitExecutionRepository } from '../../infrastructure/persistence/mongoose/repositories/VesselVisitExecutionRepository';
import { validateBody, validateQuery, validateParams } from '../middlewares/validator';
import { jwtAuthMiddleware as jwtMiddleware } from '../../infrastructure/auth/JwtMiddleware';
import { requireRole } from '../../infrastructure/auth/RbacMiddleware';
import logger from '../../shared/logger/logger';

// Validation schemas
const createComplementaryTaskSchema = Joi.object({
  vesselVisitExecutionId: Joi.string().pattern(/^VVE\d{7}$/).required(),
  categoryId: Joi.string().required(),
  description: Joi.string().max(500).required(),
  duration: Joi.number().positive().required(),
  resourcesUsed: Joi.array().items(Joi.string()).required(),
  status: Joi.string().valid('PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED').optional(),
  observations: Joi.string().max(1000).optional()
});

const updateComplementaryTaskSchema = Joi.object({
  duration: Joi.number().positive().optional(),
  status: Joi.string().valid('PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED').optional(),
  observations: Joi.string().max(1000).optional()
}).min(1); // At least one field must be provided

const listQuerySchema = Joi.object({
  vesselVisitExecutionId: Joi.string().pattern(/^VVE\d{7}$/).optional(),
  categoryId: Joi.string().optional(),
  status: Joi.string().valid('PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED').optional(),
  createdAfter: Joi.string().isoDate().optional(),
  createdBefore: Joi.string().isoDate().optional(),
  page: Joi.number().integer().min(1).optional(),
  limit: Joi.number().integer().min(1).max(100).optional()
});

const analyticsQuerySchema = Joi.object({
  startDate: Joi.string().isoDate().required(),
  endDate: Joi.string().isoDate().required()
});

const idParamSchema = Joi.object({
  id: Joi.string().pattern(/^CTASK\d{7}$/).required()
});

export default (app: Router) => {
  const route = Router();

  // Initialize dependencies
  const taskRepo = new ComplementaryTaskRepository();
  const vveRepo = new VesselVisitExecutionRepository();
  const taskService = new ComplementaryTaskService(taskRepo, vveRepo, logger);
  const controller = new ComplementaryTaskController(taskService);

  /**
   * @route   GET /api/complementary-tasks/analytics/efficiency
   * @desc    Get efficiency impact analytics
   * @access  Private (All authenticated users)
   * @note    This route must be defined BEFORE /:id to avoid conflicts
   */
  route.get(
    '/analytics/efficiency',
    jwtMiddleware,
    validateQuery(analyticsQuerySchema),
    controller.getEfficiencyImpact
  );

  /**
   * @route   POST /api/complementary-tasks
   * @desc    Create a new complementary task
   * @access  Private (LOGISTICS_OPERATOR, ADMIN)
   */
  route.post(
    '/',
    jwtMiddleware,
    requireRole('LOGISTICS_OPERATOR', 'ADMIN'),
    validateBody(createComplementaryTaskSchema),
    controller.create
  );

  /**
   * @route   GET /api/complementary-tasks
   * @desc    List all complementary tasks with filters and pagination
   * @access  Private (All authenticated users)
   */
  route.get(
    '/',
    jwtMiddleware,
    validateQuery(listQuerySchema),
    controller.list
  );

  /**
   * @route   GET /api/complementary-tasks/:id
   * @desc    Get complementary task by ID
   * @access  Private (All authenticated users)
   */
  route.get(
    '/:id',
    jwtMiddleware,
    validateParams(idParamSchema),
    controller.getById
  );

  /**
   * @route   PUT /api/complementary-tasks/:id
   * @desc    Update a complementary task
   * @access  Private (LOGISTICS_OPERATOR, ADMIN)
   */
  route.put(
    '/:id',
    jwtMiddleware,
    requireRole('LOGISTICS_OPERATOR', 'ADMIN'),
    validateParams(idParamSchema),
    validateBody(updateComplementaryTaskSchema),
    controller.update
  );

  app.use('/complementary-tasks', route);
};
