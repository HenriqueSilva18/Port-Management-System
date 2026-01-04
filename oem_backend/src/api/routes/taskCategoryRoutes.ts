/**
 * Task Category Routes
 * Defines REST API endpoints for task category management
 */

import { Router } from 'express';
import Joi from 'joi';
import { TaskCategoryController } from '../controllers/TaskCategoryController';
import { TaskCategoryService } from '../../application/services/TaskCategoryService';
import { TaskCategoryRepository } from '../../infrastructure/persistence/mongoose/repositories/TaskCategoryRepository';
import { validateBody, validateParams } from '../middlewares/validator';
import { jwtAuthMiddleware as jwtMiddleware } from '../../infrastructure/auth/JwtMiddleware';
import { requireRole } from '../../infrastructure/auth/RbacMiddleware';
import logger from '../../shared/logger/logger';

// Validation schemas
const createTaskCategorySchema = Joi.object({
  name: Joi.string().max(100).required(),
  description: Joi.string().max(500).optional(),
  defaultDurationMinutes: Joi.number().integer().min(1).optional().allow(null)
});

const updateTaskCategorySchema = Joi.object({
  name: Joi.string().max(100).optional(),
  description: Joi.string().max(500).optional().allow(''),
  defaultDurationMinutes: Joi.number().integer().min(1).optional().allow(null, 0)
}).min(1); // At least one field must be provided

const idParamSchema = Joi.object({
  id: Joi.string().pattern(/^(TCAT\d{4}|CTC\d{3,4})$/).required()
});

export default (app: Router) => {
  const route = Router();

  // Initialize dependencies
  const taskCategoryRepo = new TaskCategoryRepository();
  const taskCategoryService = new TaskCategoryService(taskCategoryRepo, logger);
  const controller = new TaskCategoryController(taskCategoryService);

  /**
   * @route   POST /api/task-categories
   * @desc    Create a new task category
   * @access  Private (LOGISTICS_OPERATOR, ADMIN)
   */
  route.post(
    '/',
    jwtMiddleware,
    requireRole('LOGISTICS_OPERATOR', 'ADMIN'),
    validateBody(createTaskCategorySchema),
    controller.create
  );

  /**
   * @route   GET /api/task-categories
   * @desc    List all task categories
   * @access  Private (All authenticated users)
   */
  route.get(
    '/',
    jwtMiddleware,
    controller.list
  );

  /**
   * @route   GET /api/task-categories/:id
   * @desc    Get task category by ID
   * @access  Private (All authenticated users)
   */
  route.get(
    '/:id',
    jwtMiddleware,
    validateParams(idParamSchema),
    controller.getById
  );

  /**
   * @route   PUT /api/task-categories/:id
   * @desc    Update a task category
   * @access  Private (LOGISTICS_OPERATOR, ADMIN)
   */
  route.put(
    '/:id',
    jwtMiddleware,
    requireRole('LOGISTICS_OPERATOR', 'ADMIN'),
    validateParams(idParamSchema),
    validateBody(updateTaskCategorySchema),
    controller.update
  );

  /**
   * @route   DELETE /api/task-categories/:id
   * @desc    Delete a task category
   * @access  Private (LOGISTICS_OPERATOR, ADMIN)
   */
  route.delete(
    '/:id',
    jwtMiddleware,
    requireRole('LOGISTICS_OPERATOR', 'ADMIN'),
    validateParams(idParamSchema),
    controller.delete
  );

  app.use('/task-categories', route);
};

