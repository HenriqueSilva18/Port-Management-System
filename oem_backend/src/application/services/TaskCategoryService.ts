/**
 * Task Category Service
 * Application layer service for managing task categories
 */

import { TaskCategoryRepository } from '../../infrastructure/persistence/mongoose/repositories/TaskCategoryRepository';
import { Logger } from '../../shared/logger/logger';
import { NotFoundError } from '../../shared/errors';
import { TaskCategoryDTO, CreateTaskCategoryDTO, UpdateTaskCategoryDTO } from '../dtos/TaskCategoryDTO';

export class TaskCategoryService {
  constructor(
    private readonly taskCategoryRepo: TaskCategoryRepository,
    private readonly logger: Logger
  ) {}

  /**
   * Create a new task category
   */
  async createTaskCategory(dto: CreateTaskCategoryDTO): Promise<TaskCategoryDTO> {
    this.logger.info('Creating task category', { name: dto.name });

    try {
      // Generate new ID
      const id = await this.generateTaskCategoryId();

      // Save to repository
      const savedCategory = await this.taskCategoryRepo.save({
        id,
        name: dto.name,
        description: dto.description || '',
        type: dto.type,
        createdAt: new Date()
      });

      this.logger.info('Task category created successfully', { id: savedCategory.id });

      return {
        id: savedCategory.id,
        name: savedCategory.name,
        description: savedCategory.description || '',
        type: savedCategory.type as any,
        createdAt: savedCategory.createdAt.toISOString()
      };
    } catch (error) {
      this.logger.error('Error creating task category', error as Error, { dto });
      throw error;
    }
  }

  /**
   * Get task category by ID
   */
  async getTaskCategory(id: string): Promise<TaskCategoryDTO> {
    this.logger.info('Fetching task category', { id });

    try {
      const taskCategory = await this.taskCategoryRepo.findById(id);

      if (!taskCategory) {
        throw new NotFoundError('Task Category', id);
      }

      return {
        id: taskCategory.id,
        name: taskCategory.name,
        description: taskCategory.description || '',
        type: taskCategory.type as any,
        createdAt: taskCategory.createdAt.toISOString()
      };
    } catch (error) {
      this.logger.error('Error fetching task category', error as Error, { id });
      throw error;
    }
  }

  /**
   * List all task categories
   */
  async listTaskCategories(): Promise<TaskCategoryDTO[]> {
    this.logger.info('Listing task categories');

    try {
      const taskCategories = await this.taskCategoryRepo.findAll();
      return taskCategories.map(category => ({
        id: category.id,
        name: category.name,
        description: category.description || '',
        type: category.type as any,
        createdAt: category.createdAt.toISOString()
      }));
    } catch (error) {
      this.logger.error('Error listing task categories', error as Error);
      throw error;
    }
  }

  /**
   * Update a task category
   */
  async updateTaskCategory(id: string, dto: UpdateTaskCategoryDTO): Promise<TaskCategoryDTO> {
    this.logger.info('Updating task category', { id, dto });

    try {
      const existingCategory = await this.taskCategoryRepo.findById(id);

      if (!existingCategory) {
        throw new NotFoundError('Task Category', id);
      }

      // Update with new values
      const updatedCategory = await this.taskCategoryRepo.update({
        id: existingCategory.id,
        name: dto.name || existingCategory.name,
        description: dto.description !== undefined ? dto.description : existingCategory.description,
        type: dto.type || existingCategory.type,
        createdAt: existingCategory.createdAt
      });

      this.logger.info('Task category updated successfully', { id });

      return {
        id: updatedCategory.id,
        name: updatedCategory.name,
        description: updatedCategory.description || '',
        type: updatedCategory.type as any,
        createdAt: updatedCategory.createdAt.toISOString()
      };
    } catch (error) {
      this.logger.error('Error updating task category', error as Error, { id, dto });
      throw error;
    }
  }

  /**
   * Generate a new task category ID
   * Format: TCAT0001
   */
  private async generateTaskCategoryId(): Promise<string> {
    const count = await this.taskCategoryRepo.count();
    const nextNumber = count + 1;
    return `TCAT${nextNumber.toString().padStart(4, '0')}`;
  }
}
