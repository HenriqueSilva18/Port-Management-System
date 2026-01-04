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
  ) { }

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
        defaultDurationMinutes: dto.defaultDurationMinutes ?? undefined,
        createdAt: new Date()
      });

      this.logger.info('Task category created successfully', { id: savedCategory.id });

      return {
        code: savedCategory.id,
        name: savedCategory.name,
        description: savedCategory.description || '',
        defaultDurationMinutes: savedCategory.defaultDurationMinutes ?? null,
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
        code: taskCategory.id,
        name: taskCategory.name,
        description: taskCategory.description || '',
        defaultDurationMinutes: taskCategory.defaultDurationMinutes ?? null,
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
        code: category.id,
        name: category.name,
        description: category.description || '',
        defaultDurationMinutes: category.defaultDurationMinutes ?? null,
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
      // Treat 0 as clearing the duration (null/undefined)
      const newDuration = dto.defaultDurationMinutes !== undefined
        ? (dto.defaultDurationMinutes === 0 || dto.defaultDurationMinutes === null ? undefined : dto.defaultDurationMinutes)
        : existingCategory.defaultDurationMinutes;

      const updatedCategory = await this.taskCategoryRepo.update({
        id: existingCategory.id,
        name: dto.name || existingCategory.name,
        description: dto.description !== undefined ? dto.description : existingCategory.description,
        defaultDurationMinutes: newDuration,
        createdAt: existingCategory.createdAt
      });

      this.logger.info('Task category updated successfully', { id });

      return {
        code: updatedCategory.id,
        name: updatedCategory.name,
        description: updatedCategory.description || '',
        defaultDurationMinutes: updatedCategory.defaultDurationMinutes ?? null,
        createdAt: updatedCategory.createdAt.toISOString()
      };
    } catch (error) {
      this.logger.error('Error updating task category', error as Error, { id, dto });
      throw error;
    }
  }

  /**
   * Delete a task category
   */
  async deleteTaskCategory(id: string): Promise<void> {
    this.logger.info('Deleting task category', { id });

    try {
      await this.taskCategoryRepo.delete(id);
      this.logger.info('Task category deleted successfully', { id });
    } catch (error) {
      this.logger.error('Error deleting task category', error as Error, { id });
      throw error;
    }
  }

  /**
   * Generate a new task category ID
   * Format: TCAT0001
   * Uses findMaxId to ensure unique IDs even after deletions
   */
  private async generateTaskCategoryId(): Promise<string> {
    // Find the maximum existing ID number
    const maxId = await this.taskCategoryRepo.findMaxId();
    
    let nextNumber: number;
    if (maxId) {
      // Extract the number from the ID (e.g., "TCAT0003" -> 3)
      const match = maxId.match(/^TCAT(\d+)$/);
      if (match) {
        nextNumber = parseInt(match[1], 10) + 1;
      } else {
        // Fallback to count + 1 if ID format is unexpected
        const count = await this.taskCategoryRepo.count();
        nextNumber = count + 1;
      }
    } else {
      // No task categories exist, start from 1
      nextNumber = 1;
    }
    
    return `TCAT${nextNumber.toString().padStart(4, '0')}`;
  }
}

