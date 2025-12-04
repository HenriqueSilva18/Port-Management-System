import {
  IComplementaryTaskRepository,
  TaskFilters,
  Pagination,
  TaskEfficiencyStatistics,
} from '../../../../domain/repositories/IComplementaryTaskRepository';
import { ComplementaryTask, TaskStatus } from '../../../../domain/entities/ComplementaryTask';
import { VesselVisitExecutionId } from '../../../../domain/value-objects/VesselVisitExecutionId';
import { DateTimeRange } from '../../../../domain/value-objects/DateTimeRange';
import {
  ComplementaryTaskModel,
  IComplementaryTaskDocument,
} from '../schemas/ComplementaryTaskSchema';
import { TaskCategoryModel } from '../schemas/TaskCategorySchema';
import logger from '../../../../shared/logger/logger';
import { NotFoundError } from '../../../../shared/errors';

/**
 * MongoDB implementation of Complementary Task Repository
 * Converts between domain entities and Mongoose documents
 */
export class ComplementaryTaskRepository implements IComplementaryTaskRepository {
  /**
   * Save a new complementary task
   */
  async save(task: ComplementaryTask): Promise<ComplementaryTask> {
    try {
      const document = this.toDocument(task);
      const savedDoc = await ComplementaryTaskModel.create(document);

      logger.info('Complementary task saved', {
        id: savedDoc._id,
        vesselVisitExecutionId: savedDoc.vesselVisitExecutionId,
        categoryId: savedDoc.categoryId,
      });

      return this.toDomain(savedDoc);
    } catch (error) {
      logger.error('Error saving complementary task', error instanceof Error ? error : undefined);
      throw error;
    }
  }

  /**
   * Find complementary task by ID
   */
  async findById(id: string): Promise<ComplementaryTask | null> {
    try {
      const document = await ComplementaryTaskModel.findById(id).exec();

      if (!document) {
        logger.debug('Complementary task not found', { id });
        return null;
      }

      return this.toDomain(document);
    } catch (error) {
      logger.error('Error finding complementary task by ID', error instanceof Error ? error : undefined, {
        id,
      });
      throw error;
    }
  }

  /**
   * Find all complementary tasks with optional filters and pagination
   */
  async findAll(
    filters?: TaskFilters,
    pagination?: Pagination
  ): Promise<ComplementaryTask[]> {
    try {
      const query = this.buildQuery(filters);
      let queryBuilder = ComplementaryTaskModel.find(query);

      // Apply pagination
      if (pagination) {
        const skip = (pagination.page - 1) * pagination.limit;
        queryBuilder = queryBuilder.skip(skip).limit(pagination.limit);
      }

      // Sort by creation date (newest first)
      queryBuilder = queryBuilder.sort({ createdAt: -1 });

      const documents = await queryBuilder.exec();

      logger.debug('Complementary tasks found', {
        count: documents.length,
        filters,
        pagination,
      });

      return documents.map((doc) => this.toDomain(doc));
    } catch (error) {
      logger.error('Error finding complementary tasks', error instanceof Error ? error : undefined);
      throw error;
    }
  }

  /**
   * Update an existing complementary task
   */
  async update(task: ComplementaryTask): Promise<ComplementaryTask> {
    try {
      const document = this.toDocument(task);
      const updatedDoc = await ComplementaryTaskModel.findByIdAndUpdate(
        task.getId(),
        document,
        { new: true, runValidators: true }
      ).exec();

      if (!updatedDoc) {
        throw new NotFoundError('ComplementaryTask', task.getId());
      }

      logger.info('Complementary task updated', {
        id: updatedDoc._id,
      });

      return this.toDomain(updatedDoc);
    } catch (error) {
      logger.error('Error updating complementary task', error instanceof Error ? error : undefined, { id: task.getId() });
      throw error;
    }
  }

  /**
   * Count total complementary tasks matching filters
   */
  async count(filters?: TaskFilters): Promise<number> {
    try {
      const query = this.buildQuery(filters);
      const count = await ComplementaryTaskModel.countDocuments(query).exec();

      logger.debug('Complementary tasks counted', {
        count,
        filters,
      });

      return count;
    } catch (error) {
      logger.error('Error counting complementary tasks', error instanceof Error ? error : undefined);
      throw error;
    }
  }

  /**
   * Get statistics about task efficiency impact within a time range
   */
  async getEfficiencyImpact(timeRange: DateTimeRange): Promise<TaskEfficiencyStatistics[]> {
    try {
      const aggregationResult = await ComplementaryTaskModel.aggregate([
        // Match tasks within time range
        {
          $match: {
            createdAt: {
              $gte: timeRange.getStart(),
              $lte: timeRange.getEnd(),
            },
          },
        },
        // Group by category
        {
          $group: {
            _id: '$categoryId',
            totalTasks: { $sum: 1 },
            totalDuration: { $sum: '$duration' },
            completedTasks: {
              $sum: {
                $cond: [{ $eq: ['$status', TaskStatus.COMPLETED] }, 1, 0],
              },
            },
          },
        },
        // Calculate averages and completion rate
        {
          $project: {
            _id: 1,
            totalTasks: 1,
            totalDuration: 1,
            averageDuration: { $divide: ['$totalDuration', '$totalTasks'] },
            completionRate: {
              $multiply: [{ $divide: ['$completedTasks', '$totalTasks'] }, 100],
            },
          },
        },
        // Sort by total duration (highest impact first)
        {
          $sort: { totalDuration: -1 },
        },
      ]).exec();

      // Fetch category names
      const statistics: TaskEfficiencyStatistics[] = [];
      for (const result of aggregationResult) {
        const category = await TaskCategoryModel.findById(result._id).exec();

        statistics.push({
          categoryId: result._id,
          categoryName: category?.name || 'Unknown',
          totalTasks: result.totalTasks,
          totalDuration: result.totalDuration,
          averageDuration: Math.round(result.averageDuration),
          completionRate: Math.round(result.completionRate * 100) / 100, // Round to 2 decimals
        });
      }

      logger.debug('Task efficiency statistics calculated', {
        timeRange: {
          start: timeRange.getStart(),
          end: timeRange.getEnd(),
        },
        resultCount: statistics.length,
      });

      return statistics;
    } catch (error) {
      logger.error('Error calculating task efficiency impact', error instanceof Error ? error : undefined);
      throw error;
    }
  }

  /**
   * Build MongoDB query from filters
   */
  private buildQuery(filters?: TaskFilters): any {
    const query: any = {};

    if (!filters) {
      return query;
    }

    if (filters.vesselVisitExecutionId) {
      query.vesselVisitExecutionId = filters.vesselVisitExecutionId.getValue();
    }

    if (filters.categoryId) {
      query.categoryId = filters.categoryId;
    }

    if (filters.status) {
      query.status = filters.status;
    }

    if (filters.createdAfter || filters.createdBefore) {
      query.createdAt = {};
      if (filters.createdAfter) {
        query.createdAt.$gte = filters.createdAfter;
      }
      if (filters.createdBefore) {
        query.createdAt.$lte = filters.createdBefore;
      }
    }

    return query;
  }

  /**
   * Convert domain entity to Mongoose document
   */
  private toDocument(task: ComplementaryTask): Partial<IComplementaryTaskDocument> {
    return {
      _id: task.getId(),
      vesselVisitExecutionId: task.getVesselVisitExecutionId().getValue(),
      categoryId: task.getCategoryId(),
      description: task.getDescription(),
      duration: task.getDuration(),
      resourcesUsed: task.getResourcesUsed(),
      status: task.getStatus(),
      observations: task.getObservations(),
      createdAt: task.getCreatedAt(),
      updatedAt: task.getUpdatedAt(),
    };
  }

  /**
   * Convert Mongoose document to domain entity
   */
  private toDomain(document: IComplementaryTaskDocument): ComplementaryTask {
    return new ComplementaryTask({
      id: document._id.toString(),
      vesselVisitExecutionId: new VesselVisitExecutionId(document.vesselVisitExecutionId),
      categoryId: document.categoryId,
      description: document.description,
      duration: document.duration,
      resourcesUsed: document.resourcesUsed,
      status: document.status as TaskStatus,
      observations: document.observations,
      createdAt: new Date(document.createdAt),
      updatedAt: new Date(document.updatedAt),
    });
  }
}

