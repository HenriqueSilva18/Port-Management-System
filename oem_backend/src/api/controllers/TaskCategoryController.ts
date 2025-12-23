/**
 * Task Category Controller
 * Handles HTTP requests for task category management
 */

import { Request, Response, NextFunction } from 'express';
import { TaskCategoryService } from '../../application/services/TaskCategoryService';
import { CreateTaskCategoryDTO, UpdateTaskCategoryDTO } from '../../application/dtos/TaskCategoryDTO';

export class TaskCategoryController {
  constructor(private readonly taskCategoryService: TaskCategoryService) { }

  /**
   * Create a new task category
   * POST /api/task-categories
   */
  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const dto: CreateTaskCategoryDTO = req.body;
      const taskCategory = await this.taskCategoryService.createTaskCategory(dto);

      res.status(201).json(taskCategory);
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get task category by ID
   * GET /api/task-categories/:id
   */
  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const taskCategory = await this.taskCategoryService.getTaskCategory(id);

      res.status(200).json(taskCategory);
    } catch (error) {
      next(error);
    }
  };

  /**
   * List all task categories
   * GET /api/task-categories
   */
  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const taskCategories = await this.taskCategoryService.listTaskCategories();

      res.status(200).json(taskCategories);
    } catch (error) {
      next(error);
    }
  };

  /**
   * Update a task category
   * PUT /api/task-categories/:id
   */
  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const dto: UpdateTaskCategoryDTO = req.body;

      const taskCategory = await this.taskCategoryService.updateTaskCategory(id, dto);

      res.status(200).json(taskCategory);
    } catch (error) {
      next(error);
    }
  };

  /**
   * Delete a task category
   * DELETE /api/task-categories/:id
   */
  delete = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      await this.taskCategoryService.deleteTaskCategory(id);

      res.status(204).send();
    } catch (error) {
      next(error);
    }
  };
}

