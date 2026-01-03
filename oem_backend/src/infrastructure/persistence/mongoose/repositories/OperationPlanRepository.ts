import {
  IOperationPlanRepository,
  PlanFilters,
  Pagination,
  EnhancedPlanFilters,
  EnhancedPagination,
} from '../../../../domain/repositories/IOperationPlanRepository';
import { OperationPlan, Operation, OperationType, OperationStatus, VesselInfo } from '../../../../domain/entities/OperationPlan';
import { OperationPlanId } from '../../../../domain/value-objects/OperationPlanId';
import {
  OperationPlanModel,
  IOperationPlanDocument,
  IOperationDocument,
  IVesselInfoDocument,
} from '../schemas/OperationPlanSchema';
import logger from '../../../../shared/logger/logger';
import { NotFoundError } from '../../../../shared/errors';

/**
 * MongoDB implementation of Operation Plan Repository
 */
export class OperationPlanRepository implements IOperationPlanRepository {
  /**
   * Save a new operation plan
   */
  async save(plan: OperationPlan): Promise<OperationPlan> {
    try {
      const document = this.toDocument(plan);
      const savedDoc = await OperationPlanModel.create(document);

      logger.info('Operation plan saved', {
        id: savedDoc._id,
        notificationId: savedDoc.notificationId,
      });

      return this.toDomain(savedDoc);
    } catch (error) {
      logger.error('Error saving operation plan', error instanceof Error ? error : undefined);
      throw error;
    }
  }

  /**
   * Find operation plan by ID
   */
  async findById(id: OperationPlanId): Promise<OperationPlan | null> {
    try {
      const document = await OperationPlanModel.findById(id.getValue()).exec();

      if (!document) {
        logger.debug('Operation plan not found', { id: id.getValue() });
        return null;
      }

      return this.toDomain(document);
    } catch (error) {
      logger.error('Error finding operation plan by ID', error instanceof Error ? error : undefined, {
        id: id.getValue(),
      });
      throw error;
    }
  }

  /**
   * Find operation plan by Notification ID
   */
  async findByNotificationId(notificationId: string): Promise<OperationPlan | null> {
    try {
      const document = await OperationPlanModel.findOne({ notificationId }).exec();

      if (!document) {
        logger.debug('Operation plan not found for notification', { notificationId });
        return null;
      }

      return this.toDomain(document);
    } catch (error) {
      logger.error('Error finding operation plan by Notification ID', error instanceof Error ? error : undefined, {
        notificationId,
      });
      throw error;
    }
  }

  /**
   * Find all operation plans with optional filters and pagination
   */
  async findAll(
    filters?: PlanFilters | EnhancedPlanFilters,
    pagination?: Pagination | EnhancedPagination
  ): Promise<OperationPlan[]> {
    try {
      const query = this.isEnhancedFilters(filters)
        ? this.buildEnhancedQuery(filters)
        : this.buildQuery(filters);

      let queryBuilder = OperationPlanModel.find(query);

      // Apply pagination
      if (pagination) {
        const skip = (pagination.page - 1) * pagination.limit;
        queryBuilder = queryBuilder.skip(skip).limit(pagination.limit);
      }

      // Apply sorting
      const sortOptions = this.buildSortOptions(pagination);
      queryBuilder = queryBuilder.sort(sortOptions);

      const documents = await queryBuilder.exec();

      logger.debug('Operation plans found', {
        count: documents.length,
        filters,
        pagination,
      });

      return documents.map((doc) => this.toDomain(doc));
    } catch (error) {
      logger.error('Error finding operation plans', error instanceof Error ? error : undefined);
      throw error;
    }
  }

  /**
   * Update an existing operation plan
   */
  async update(plan: OperationPlan): Promise<OperationPlan> {
    try {
      const document = this.toDocument(plan);
      const updatedDoc = await OperationPlanModel.findByIdAndUpdate(
        plan.getId().getValue(),
        document,
        { new: true, runValidators: true }
      ).exec();

      if (!updatedDoc) {
        throw new NotFoundError('OperationPlan', plan.getId().getValue());
      }

      logger.info('Operation plan updated', {
        id: updatedDoc._id,
      });

      return this.toDomain(updatedDoc);
    } catch (error) {
      logger.error('Error updating operation plan', error instanceof Error ? error : undefined, {
        id: plan.getId().getValue(),
      });
      throw error;
    }
  }

  /**
   * Delete an operation plan
   */
  async delete(id: OperationPlanId): Promise<void> {
    try {
      const result = await OperationPlanModel.findByIdAndDelete(id.getValue()).exec();

      if (!result) {
        throw new NotFoundError('OperationPlan', id.getValue());
      }

      logger.info('Operation plan deleted', {
        id: id.getValue(),
      });
    } catch (error) {
      logger.error('Error deleting operation plan', error instanceof Error ? error : undefined, {
        id: id.getValue(),
      });
      throw error;
    }
  }

  /**
   * Count total operation plans matching filters
   */
  async count(filters?: PlanFilters | EnhancedPlanFilters): Promise<number> {
    try {
      const query = this.isEnhancedFilters(filters)
        ? this.buildEnhancedQuery(filters)
        : this.buildQuery(filters);

      const count = await OperationPlanModel.countDocuments(query).exec();

      logger.debug('Operation plans counted', {
        count,
        filters,
      });

      return count;
    } catch (error) {
      logger.error('Error counting operation plans', error instanceof Error ? error : undefined);
      throw error;
    }
  }

  /**
   * Find the maximum operation plan ID in the database
   */
  async findMaxId(): Promise<string | null> {
    try {
      const result = await OperationPlanModel.findOne()
        .sort({ _id: -1 })
        .select('_id')
        .exec();

      if (!result) {
        return null;
      }

      return result._id.toString();
    } catch (error) {
      logger.error('Error finding max operation plan ID', error instanceof Error ? error : undefined);
      throw error;
    }
  }

  /**
   * Type guard to check if filters are EnhancedPlanFilters
   */
  private isEnhancedFilters(filters?: PlanFilters | EnhancedPlanFilters): filters is EnhancedPlanFilters {
    if (!filters) return false;

    const enhanced = filters as EnhancedPlanFilters;
    return !!(
      enhanced.targetDateStart ||
      enhanced.targetDateEnd ||
      enhanced.statuses ||
      enhanced.operationType ||
      enhanced.vesselName ||
      enhanced.vesselIMO ||
      enhanced.assignedResources
    );
  }

  /**
   * Build MongoDB query from filters
   */
  private buildQuery(filters?: PlanFilters): any {
    const query: any = {};

    if (!filters) {
      return query;
    }

    if (filters.notificationId) {
      query.notificationId = filters.notificationId;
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
   * Build sort options for MongoDB query
   */
  private buildSortOptions(pagination?: Pagination | EnhancedPagination): any {
    const enhancedPagination = pagination as EnhancedPagination;

    if (enhancedPagination?.sortBy) {
      const { field, order } = enhancedPagination.sortBy;
      const sortDirection = order === 'desc' ? -1 : 1;

      switch (field) {
        case 'startTime':
          return { 'operations.startTime': sortDirection };
        case 'sequenceNumber':
          return { 'operations.sequenceNumber': sortDirection };
        case 'createdAt':
          return { createdAt: sortDirection };
        case 'vesselName':
          // Sort by vessel name (US 4.1.3)
          return { 'vesselInfo.name': sortDirection };
        default:
          return { 'operations.startTime': 1 };
      }
    }

    return { 'operations.startTime': 1 };
  }

  /**
   * Build enhanced MongoDB query from filters
   */
  private buildEnhancedQuery(filters?: EnhancedPlanFilters): any {
    const query: any = {};

    if (!filters) {
      return query;
    }

    // Base filters
    if (filters.notificationId) {
      query.notificationId = filters.notificationId;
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

    // Date range filtering on metadata creationDate
    if (filters.targetDateStart || filters.targetDateEnd) {
      query['metadata.creationDate'] = {};
      if (filters.targetDateStart) {
        query['metadata.creationDate'].$gte = filters.targetDateStart;
      }
      if (filters.targetDateEnd) {
        query['metadata.creationDate'].$lte = filters.targetDateEnd;
      }
    }

    // Status filtering
    if (filters.statuses && filters.statuses.length > 0) {
      query['operations.status'] = { $in: filters.statuses };
    }

    // Operation type filtering
    if (filters.operationType) {
      query['operations.type'] = filters.operationType;
    }

    // Vessel name partial match (US 4.1.3)
    // Note: This requires joining with notifications collection via vesselName field
    // For now, we'll use a regex on notificationId or add vesselInfo to the plan schema
    if (filters.vesselName) {
      // Search in embedded vessel info if available, or use a lookup
      query['vesselInfo.name'] = { $regex: filters.vesselName, $options: 'i' };
    }

    // Vessel IMO exact match (US 4.1.3)
    if (filters.vesselIMO) {
      query['vesselInfo.imo'] = filters.vesselIMO;
    }

    // Assigned resources filter (US 4.1.3)
    if (filters.assignedResources && filters.assignedResources.length > 0) {
      // Match plans where any operation has any of these resources assigned
      query.$or = [
        { 'operations.assignedCrane': { $in: filters.assignedResources } },
        { 'operations.assignedStaff': { $in: filters.assignedResources } }
      ];
    }

    return query;
  }

  /**
   * Convert domain entity to Mongoose document
   */
  private toDocument(plan: OperationPlan): Partial<IOperationPlanDocument> {
    const metadata = plan.getMetadata();
    const vesselInfo = plan.getVesselInfo();

    return {
      _id: plan.getId().getValue(),
      notificationId: plan.getNotificationId(),
      vesselInfo: vesselInfo ? {
        imo: vesselInfo.imo,
        name: vesselInfo.name,
        assignedDock: vesselInfo.assignedDock
      } : undefined,
      operations: plan.getOperations().map((op): IOperationDocument => ({
        type: op.type,
        containerIso: op.containerIso,
        sequenceNumber: op.sequenceNumber,
        startTime: op.startTime,
        endTime: op.endTime,
        status: op.status,
        assignedCrane: op.assignedCrane,
        assignedStaff: op.assignedStaff
      })),
      delay: plan.getDelay(),
      metadata: {
        creationDate: metadata.creationDate,
        author: metadata.author,
        authorId: metadata.authorId,
        authorEmail: metadata.authorEmail,
        algorithmUsed: metadata.algorithmUsed
      },
      createdAt: plan.getCreatedAt(),
      updatedAt: plan.getUpdatedAt(),
    };
  }

  /**
   * Convert Mongoose document to domain entity
   */
  private toDomain(document: IOperationPlanDocument): OperationPlan {
    const operations: Operation[] = document.operations.map((op) => ({
      type: op.type as OperationType,
      containerIso: op.containerIso,
      sequenceNumber: op.sequenceNumber,
      startTime: new Date(op.startTime),
      endTime: new Date(op.endTime),
      status: op.status as OperationStatus,
      assignedCrane: op.assignedCrane,
      assignedStaff: op.assignedStaff
    }));

    return new OperationPlan({
      id: new OperationPlanId(document._id.toString()),
      notificationId: document.notificationId,
      vesselInfo: document.vesselInfo ? {
        imo: document.vesselInfo.imo,
        name: document.vesselInfo.name,
        assignedDock: document.vesselInfo.assignedDock
      } : undefined,
      operations,
      delay: document.delay || 0,
      metadata: {
        creationDate: new Date(document.metadata.creationDate),
        author: document.metadata.author,
        authorId: document.metadata.authorId,
        // Fallback for legacy documents that don't have authorEmail yet
        authorEmail: document.metadata.authorEmail || 'iarti@system',
        algorithmUsed: document.metadata.algorithmUsed
      },
      createdAt: new Date(document.createdAt),
      updatedAt: new Date(document.updatedAt),
    });
  }
}
