import { TaskCategoryModel, ITaskCategoryDocument } from '../schemas/TaskCategorySchema';
import logger from '../../../../shared/logger/logger';
import { NotFoundError } from '../../../../shared/errors';

/**
 * Task Category data structure
 */
export interface TaskCategory {
  id: string;
  name: string;
  description?: string;
  defaultDurationMinutes?: number;
  createdAt: Date;
}

/**
 * Filters for querying task categories
 */
export interface TaskCategoryFilters {
  name?: string;
}

/**
 * MongoDB implementation of Task Category Repository
 */
export class TaskCategoryRepository {
  /**
   * Save a new task category
   */
  async save(category: TaskCategory): Promise<TaskCategory> {
    try {
      const document = {
        _id: category.id,
        name: category.name,
        description: category.description,
        defaultDurationMinutes: category.defaultDurationMinutes,
        createdAt: category.createdAt,
      };

      const savedDoc = await TaskCategoryModel.create(document);

      logger.info('Task category saved', {
        id: savedDoc._id,
        name: savedDoc.name,
      });

      return this.toDomain(savedDoc);
    } catch (error) {
      logger.error('Error saving task category', error instanceof Error ? error : undefined);
      throw error;
    }
  }

  /**
   * Find task category by ID
   */
  async findById(id: string): Promise<TaskCategory | null> {
    try {
      const document = await TaskCategoryModel.findById(id).exec();

      if (!document) {
        logger.debug('Task category not found', { id });
        return null;
      }

      return this.toDomain(document);
    } catch (error) {
      logger.error('Error finding task category by ID', error instanceof Error ? error : undefined, {
        id,
      });
      throw error;
    }
  }

  /**
   * Find all task categories with optional filters
   */
  async findAll(filters?: TaskCategoryFilters): Promise<TaskCategory[]> {
    try {
      const query = this.buildQuery(filters);
      const documents = await TaskCategoryModel.find(query).sort({ name: 1 }).exec();

      logger.debug('Task categories found', {
        count: documents.length,
        filters,
      });

      return documents.map((doc) => this.toDomain(doc));
    } catch (error) {
      logger.error('Error finding task categories', error instanceof Error ? error : undefined);
      throw error;
    }
  }

  /**
   * Update an existing task category
   */
  async update(category: TaskCategory): Promise<TaskCategory> {
    try {
      // Build update document - use $unset for undefined fields
      const updateDoc: any = {
        $set: {
          name: category.name,
          description: category.description,
        }
      };

      // Handle defaultDurationMinutes: if undefined, unset it; otherwise set it
      if (category.defaultDurationMinutes === undefined) {
        updateDoc.$unset = { defaultDurationMinutes: 1 };
      } else {
        updateDoc.$set.defaultDurationMinutes = category.defaultDurationMinutes;
      }

      const updatedDoc = await TaskCategoryModel.findByIdAndUpdate(
        category.id,
        updateDoc,
        { new: true, runValidators: true }
      ).exec();

      if (!updatedDoc) {
        throw new NotFoundError('TaskCategory', category.id);
      }

      logger.info('Task category updated', {
        id: updatedDoc._id,
      });

      return this.toDomain(updatedDoc);
    } catch (error) {
      logger.error('Error updating task category', error instanceof Error ? error : undefined, { id: category.id });
      throw error;
    }
  }

  /**
   * Delete a task category
   */
  async delete(id: string): Promise<void> {
    try {
      const result = await TaskCategoryModel.findByIdAndDelete(id).exec();

      if (!result) {
        throw new NotFoundError('TaskCategory', id);
      }

      logger.info('Task category deleted', { id });
    } catch (error) {
      logger.error('Error deleting task category', error instanceof Error ? error : undefined, {
        id,
      });
      throw error;
    }
  }

  /**
   * Count total task categories matching filters
   */
  async count(filters?: TaskCategoryFilters): Promise<number> {
    try {
      const query = this.buildQuery(filters);
      const count = await TaskCategoryModel.countDocuments(query).exec();

      logger.debug('Task categories counted', {
        count,
        filters,
      });

      return count;
    } catch (error) {
      logger.error('Error counting task categories', error instanceof Error ? error : undefined);
      throw error;
    }
  }

  /**
   * Find the maximum task category ID in the database
   * Used for generating new unique IDs
   */
  async findMaxId(): Promise<string | null> {
    try {
      const result = await TaskCategoryModel.findOne()
        .sort({ _id: -1 })
        .select('_id')
        .exec();

      if (!result) {
        return null;
      }

      return result._id.toString();
    } catch (error) {
      logger.error('Error finding max task category ID', error instanceof Error ? error : undefined);
      throw error;
    }
  }

  /**
   * Build MongoDB query from filters
   */
  private buildQuery(filters?: TaskCategoryFilters): any {
    const query: any = {};

    if (!filters) {
      return query;
    }

    if (filters.name) {
      query.name = { $regex: filters.name, $options: 'i' }; // Case-insensitive search
    }

    return query;
  }

  /**
   * Convert Mongoose document to domain object
   */
  private toDomain(document: ITaskCategoryDocument): TaskCategory {
    return {
      id: document._id.toString(),
      name: document.name,
      description: document.description,
      defaultDurationMinutes: document.defaultDurationMinutes,
      createdAt: new Date(document.createdAt),
    };
  }
}

