import {
  IVesselVisitExecutionRepository,
  ExecutionFilters,
  Pagination,
} from '../../../../domain/repositories/IVesselVisitExecutionRepository';
import {
  VesselVisitExecution,
  ExecutionStatus,
  ExecutedOperation,
} from '../../../../domain/entities/VesselVisitExecution';
import { VesselVisitExecutionId } from '../../../../domain/value-objects/VesselVisitExecutionId';
import { OperationPlanId } from '../../../../domain/value-objects/OperationPlanId';
import {
  VesselVisitExecutionModel,
  IVesselVisitExecutionDocument,
} from '../schemas/VesselVisitExecutionSchema';
import { OperationPlanModel } from '../schemas/OperationPlanSchema';
import logger from '../../../../shared/logger/logger';
import { NotFoundError, BusinessRuleError } from '../../../../shared/errors';

/**
 * MongoDB implementation of Vessel Visit Execution Repository
 * Converts between domain entities and Mongoose documents
 * Ensures referential integrity with operation plans
 */
export class VesselVisitExecutionRepository implements IVesselVisitExecutionRepository {
  /**
   * Save a new vessel visit execution
   */
  async save(execution: VesselVisitExecution): Promise<VesselVisitExecution> {
    try {
      // Verify referential integrity if operationPlanId is provided
      if (execution.getOperationPlanId()) {
        await this.verifyOperationPlanExists(execution.getOperationPlanId()!);
      }

      const document = this.toDocument(execution);
      const savedDoc = await VesselVisitExecutionModel.create(document);

      logger.info('Vessel visit execution saved', {
        id: savedDoc._id,
        vesselId: savedDoc.vesselId,
        operationPlanId: savedDoc.operationPlanId,
      });

      return this.toDomain(savedDoc);
    } catch (error) {
      logger.error('Error saving vessel visit execution', error instanceof Error ? error : undefined);
      throw error;
    }
  }

  /**
   * Find vessel visit execution by ID
   */
  async findById(id: VesselVisitExecutionId): Promise<VesselVisitExecution | null> {
    try {
      const document = await VesselVisitExecutionModel.findById(id.getValue()).exec();

      if (!document) {
        logger.debug('Vessel visit execution not found', { id: id.getValue() });
        return null;
      }

      return this.toDomain(document);
    } catch (error) {
      logger.error('Error finding vessel visit execution by ID', error instanceof Error ? error : undefined, {
        id: id.getValue(),
      });
      throw error;
    }
  }

  /**
   * Find all vessel visit executions with optional filters and pagination
   */
  async findAll(
    filters?: ExecutionFilters,
    pagination?: Pagination
  ): Promise<VesselVisitExecution[]> {
    try {
      const query = this.buildQuery(filters);
      let queryBuilder = VesselVisitExecutionModel.find(query);

      // Apply pagination
      if (pagination) {
        const skip = (pagination.page - 1) * pagination.limit;
        queryBuilder = queryBuilder.skip(skip).limit(pagination.limit);
      }

      // Sort by arrival date (newest first)
      queryBuilder = queryBuilder.sort({ actualArrival: -1 });

      const documents = await queryBuilder.exec();

      logger.debug('Vessel visit executions found', {
        count: documents.length,
        filters,
        pagination,
      });

      return documents.map((doc) => this.toDomain(doc));
    } catch (error) {
      logger.error('Error finding vessel visit executions', error instanceof Error ? error : undefined);
      throw error;
    }
  }

  /**
   * Update an existing vessel visit execution
   */
  async update(execution: VesselVisitExecution): Promise<VesselVisitExecution> {
    try {
      // Verify referential integrity if operationPlanId is provided
      if (execution.getOperationPlanId()) {
        await this.verifyOperationPlanExists(execution.getOperationPlanId()!);
      }

      const document = this.toDocument(execution);
      const updatedDoc = await VesselVisitExecutionModel.findByIdAndUpdate(
        execution.getId().getValue(),
        document,
        { new: true, runValidators: true }
      ).exec();

      if (!updatedDoc) {
        throw new NotFoundError('VesselVisitExecution', execution.getId().getValue());
      }

      logger.info('Vessel visit execution updated', {
        id: updatedDoc._id,
      });

      return this.toDomain(updatedDoc);
    } catch (error) {
      logger.error('Error updating vessel visit execution', error instanceof Error ? error : undefined, {
        id: execution.getId().getValue(),
      });
      throw error;
    }
  }

  /**
   * Count total vessel visit executions matching filters
   */
  async count(filters?: ExecutionFilters): Promise<number> {
    try {
      const query = this.buildQuery(filters);
      const count = await VesselVisitExecutionModel.countDocuments(query).exec();

      logger.debug('Vessel visit executions counted', {
        count,
        filters,
      });

      return count;
    } catch (error) {
      logger.error('Error counting vessel visit executions', error instanceof Error ? error : undefined);
      throw error;
    }
  }

  /**
   * Find the maximum VVE ID in the database
   */
  async findMaxId(): Promise<string | null> {
    try {
      const result = await VesselVisitExecutionModel.findOne()
        .sort({ _id: -1 })
        .select('_id')
        .exec();

      if (!result) {
        return null;
      }

      return result._id.toString();
    } catch (error) {
      logger.error('Error finding max VVE ID', error instanceof Error ? error : undefined);
      throw error;
    }
  }

  /**
   * Delete a vessel visit execution by ID
   */
  async delete(id: VesselVisitExecutionId): Promise<void> {
    try {
      const result = await VesselVisitExecutionModel.findByIdAndDelete(id.getValue()).exec();

      if (!result) {
        throw new NotFoundError('VesselVisitExecution', id.getValue());
      }

      logger.info('Vessel visit execution deleted', { id: id.getValue() });
    } catch (error) {
      logger.error('Error deleting vessel visit execution', error instanceof Error ? error : undefined, {
        id: id.getValue(),
      });
      throw error;
    }
  }

  /**
   * Find vessel visit execution by notification ID
   */
  async findByNotificationId(notificationId: string): Promise<VesselVisitExecution | null> {
    try {
      const document = await VesselVisitExecutionModel.findOne({ notificationId }).exec();

      if (!document) {
        return null;
      }

      return this.toDomain(document);
    } catch (error) {
      logger.error('Error finding VVE by notification ID', error instanceof Error ? error : undefined, {
        notificationId,
      });
      throw error;
    }
  }

  /**
   * Verify that an operation plan exists (referential integrity)
   */
  private async verifyOperationPlanExists(operationPlanId: OperationPlanId): Promise<void> {
    const exists = await OperationPlanModel.exists({ _id: operationPlanId.getValue() });

    if (!exists) {
      throw new BusinessRuleError(
        `Operation plan with ID ${operationPlanId.getValue()} does not exist. Cannot create/update vessel visit execution with invalid operation plan reference.`
      );
    }
  }

  /**
   * Build MongoDB query from filters
   */
  private buildQuery(filters?: ExecutionFilters): any {
    const query: any = {};

    if (!filters) {
      logger.debug('No filters provided, returning empty query');
      return query;
    }

    logger.debug('Building query with filters', { filters });

    if (filters.vesselId) {
      query.vesselId = filters.vesselId;
    }

    if (filters.operationPlanId) {
      query.operationPlanId = filters.operationPlanId.getValue();
    }

    if (filters.status) {
      query.status = filters.status;
      logger.debug('Status filter applied', { status: filters.status });
    }

    if (filters.arrivalAfter || filters.arrivalBefore) {
      query.actualArrival = {};
      if (filters.arrivalAfter) {
        query.actualArrival.$gte = filters.arrivalAfter;
      }
      if (filters.arrivalBefore) {
        query.actualArrival.$lte = filters.arrivalBefore;
      }
    }

    if (filters.departureAfter || filters.departureBefore) {
      query.actualDeparture = {};
      if (filters.departureAfter) {
        query.actualDeparture.$gte = filters.departureAfter;
      }
      if (filters.departureBefore) {
        query.actualDeparture.$lte = filters.departureBefore;
      }
    }

    logger.debug('Final MongoDB query', { query });

    return query;
  }

  /**
   * Convert domain entity to Mongoose document
   */
  private toDocument(
    execution: VesselVisitExecution
  ): Partial<IVesselVisitExecutionDocument> {
    return {
      _id: execution.getId().getValue(),
      vesselId: execution.getVesselId(),
      notificationId: execution.getNotificationId(),
      operationPlanId: execution.getOperationPlanId()?.getValue(),
      actualArrival: execution.getActualArrival(),
      actualUnberth: execution.getActualUnberth() || undefined,
      actualDeparture: execution.getActualDeparture() || undefined,
      actualDockId: execution.getActualDockId() || undefined,
      executedOperations: execution.getExecutedOperations().map((op) => ({
        operationId: op.operationId,
        cargoType: op.cargoType,
        quantity: op.quantity,
        actualDuration: op.actualDuration,
        resourcesUsed: op.resourcesUsed,
        actualStart: op.actualStart,
        actualEnd: op.actualEnd,
        status: op.status,
        plannedOperationSequence: op.plannedOperationSequence,
        operationType: op.operationType,
      })),
      status: execution.getStatus(),
      author: execution.getAuthor(),
      createdAt: execution.getCreatedAt(),
      updatedAt: execution.getUpdatedAt(),
      // Delay fields
      arrivalDelay: execution.getArrivalDelay(),
      departureDelay: execution.getDepartureDelay(),
      totalDelay: execution.getTotalDelay(),
      expectedArrival: execution.getExpectedArrival(),
      expectedDeparture: execution.getExpectedDeparture()
    };
  }

  /**
   * Convert Mongoose document to domain entity
   */
  private toDomain(document: IVesselVisitExecutionDocument): VesselVisitExecution {
    const executedOperations: ExecutedOperation[] = document.executedOperations.map((op) => ({
      operationId: op.operationId,
      cargoType: op.cargoType,
      quantity: op.quantity,
      actualDuration: op.actualDuration,
      resourcesUsed: op.resourcesUsed,
      actualStart: new Date(op.actualStart),
      actualEnd: new Date(op.actualEnd),
      status: op.status as any,
      plannedOperationSequence: op.plannedOperationSequence,
      operationType: op.operationType
    }));

    return new VesselVisitExecution({
      id: new VesselVisitExecutionId(document._id.toString()),
      vesselId: document.vesselId,
      notificationId: document.notificationId,
      operationPlanId: document.operationPlanId
        ? new OperationPlanId(document.operationPlanId)
        : null,
      actualArrival: new Date(document.actualArrival),
      actualUnberth: document.actualUnberth ? new Date(document.actualUnberth) : null,
      actualDeparture: document.actualDeparture
        ? new Date(document.actualDeparture)
        : null,
      actualDockId: document.actualDockId || null,
      executedOperations,
      status: document.status as ExecutionStatus,
      author: document.author || 'Unknown', // Fallback for existing records (though migration is better)
      createdAt: new Date(document.createdAt),
      updatedAt: new Date(document.updatedAt),
      // Delay fields
      arrivalDelay: document.arrivalDelay,
      departureDelay: document.departureDelay,
      totalDelay: document.totalDelay,
      expectedArrival: document.expectedArrival ? new Date(document.expectedArrival) : null,
      expectedDeparture: document.expectedDeparture ? new Date(document.expectedDeparture) : null
    });
  }
}
