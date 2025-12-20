import {
  IOperationPlanRepository,
  PlanFilters,
  Pagination,
} from '../../../../domain/repositories/IOperationPlanRepository';
import { OperationPlan, PlannedOperation } from '../../../../domain/entities/OperationPlan';
import { OperationPlanId } from '../../../../domain/value-objects/OperationPlanId';
import {
  OperationPlanModel,
  IOperationPlanDocument,
} from '../schemas/OperationPlanSchema';
import logger from '../../../../shared/logger/logger';
import { NotFoundError } from '../../../../shared/errors';

/**
 * MongoDB implementation of Operation Plan Repository
 * Converts between domain entities and Mongoose documents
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
        vesselVisitId: savedDoc.vesselVisitId,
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
   * Find operation plan by Vessel Visit ID
   */
  async findByVesselVisitId(vesselVisitId: string): Promise<OperationPlan | null> {
    try {
      const document = await OperationPlanModel.findOne({ vesselVisitId }).exec();

      if (!document) {
        logger.debug('Operation plan not found for vessel visit', { vesselVisitId });
        return null;
      }

      return this.toDomain(document);
    } catch (error) {
      logger.error('Error finding operation plan by Vessel Visit ID', error instanceof Error ? error : undefined, {
        vesselVisitId,
      });
      throw error;
    }
  }

  /**
   * Find all operation plans with optional filters and pagination
   */
  async findAll(
    filters?: PlanFilters,
    pagination?: Pagination
  ): Promise<OperationPlan[]> {
    try {
      const query = this.buildQuery(filters);
      let queryBuilder = OperationPlanModel.find(query);

      // Apply pagination
      if (pagination) {
        const skip = (pagination.page - 1) * pagination.limit;
        queryBuilder = queryBuilder.skip(skip).limit(pagination.limit);
      }

      // Sort by creation date (newest first)
      queryBuilder = queryBuilder.sort({ createdAt: -1 });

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
  async count(filters?: PlanFilters): Promise<number> {
    try {
      const query = this.buildQuery(filters);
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
   * Build MongoDB query from filters
   */
  private buildQuery(filters?: PlanFilters): any {
    const query: any = {};

    if (!filters) {
      return query;
    }

    if (filters.vesselVisitId) {
      query.vesselVisitId = filters.vesselVisitId;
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
  private toDocument(plan: OperationPlan): Partial<IOperationPlanDocument> {
    const metadata = plan.getMetadata();

    return {
      _id: plan.getId().getValue(),
      targetDate: plan.getTargetDate(),
      vesselVisitId: plan.getVesselVisitId(),
      vvnCount: plan.getVvnCount(),
      vvnSummaries: plan.getVvnSummaries().map(v => ({
        vvnId: v.vvnId,
        vesselId: v.vesselId,
        vesselName: v.vesselName,
        estimatedArrival: v.estimatedArrival,
        estimatedDeparture: v.estimatedDeparture,
        berthId: v.berthId
      })),
      plannedOperations: plan.getPlannedOperations().map((op) => ({
        operationId: op.operationId,
        cargoType: op.cargoType,
        quantity: op.quantity,
        estimatedDuration: op.estimatedDuration,
        assignedResources: op.assignedResources,
        scheduledStart: op.scheduledStart,
        scheduledEnd: op.scheduledEnd,
      })),
      metadata: {
        creationDate: metadata.creationDate,
        author: metadata.author,
        authorId: metadata.authorId,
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
    const plannedOperations: PlannedOperation[] = document.plannedOperations.map((op) => ({
      operationId: op.operationId,
      cargoType: op.cargoType,
      quantity: op.quantity,
      estimatedDuration: op.estimatedDuration,
      assignedResources: op.assignedResources,
      scheduledStart: new Date(op.scheduledStart),
      scheduledEnd: new Date(op.scheduledEnd),
    }));

    return new OperationPlan({
      id: new OperationPlanId(document._id.toString()),
      targetDate: new Date(document.targetDate),
      vesselVisitId: document.vesselVisitId,
      vvnCount: document.vvnCount,
      vvnSummaries: document.vvnSummaries?.map(v => ({
        vvnId: v.vvnId,
        vesselId: v.vesselId,
        vesselName: v.vesselName,
        estimatedArrival: new Date(v.estimatedArrival),
        estimatedDeparture: new Date(v.estimatedDeparture),
        berthId: v.berthId
      })) || [],
      plannedOperations,
      metadata: {
        creationDate: new Date(document.metadata.creationDate),
        author: document.metadata.author,
        authorId: document.metadata.authorId,
        algorithmUsed: document.metadata.algorithmUsed
      },
      createdAt: new Date(document.createdAt),
      updatedAt: new Date(document.updatedAt),
    });
  }
}
