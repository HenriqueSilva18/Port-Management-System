/**
 * Complementary Task Controller
 * Handles HTTP requests for complementary task management
 */

import { Request, Response, NextFunction } from 'express';
import { ComplementaryTaskService } from '../../application/services/ComplementaryTaskService';
import {
  CreateComplementaryTaskDTO,
  UpdateComplementaryTaskDTO,
  ComplementaryTaskFilters
} from '../../application/dtos/ComplementaryTaskDTO';

export class ComplementaryTaskController {
  constructor(private readonly taskService: ComplementaryTaskService) {}

  /**
   * Create a new complementary task
   * POST /api/complementary-tasks
   */
  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const dto: CreateComplementaryTaskDTO = req.body;
      const task = await this.taskService.createTask(dto);

      res.status(201).json(task);
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get complementary task by ID
   * GET /api/complementary-tasks/:id
   */
  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const task = await this.taskService.getTask(id);

      res.status(200).json(task);
    } catch (error) {
      next(error);
    }
  };

  /**
   * List complementary tasks with filters and pagination
   * GET /api/complementary-tasks
   */
  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const filters: ComplementaryTaskFilters = {
        vesselVisitExecutionId: req.query.vesselVisitExecutionId as string,
        categoryId: req.query.categoryId as string,
        status: req.query.status as any,
        createdAfter: req.query.createdAfter as string,
        createdBefore: req.query.createdBefore as string
      };

      const pagination = {
        page: parseInt(req.query.page as string) || 1,
        limit: parseInt(req.query.limit as string) || 10
      };

      const result = await this.taskService.listTasks(filters, pagination);

      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  /**
   * Update a complementary task
   * PUT /api/complementary-tasks/:id
   */
  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const dto: UpdateComplementaryTaskDTO = req.body;

      const task = await this.taskService.updateTask(id, dto);

      res.status(200).json(task);
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get efficiency impact analytics
   * GET /api/complementary-tasks/analytics/efficiency
   */
  getEfficiencyImpact = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const startDate = req.query.startDate as string;
      const endDate = req.query.endDate as string;

      const analytics = await this.taskService.getEfficiencyImpact(startDate, endDate);

      res.status(200).json(analytics);
    } catch (error) {
      next(error);
    }
  };
}
