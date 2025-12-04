/**
 * Operation Plan Service
 * Application layer service for managing operation plans
 * Orchestrates use cases and coordinates between domain and infrastructure
 */

import { IOperationPlanRepository, PlanFilters, OperationPlanPagination } from '../../domain/repositories';
import { OperationPlan } from '../../domain/entities/OperationPlan';
import { OperationPlanId } from '../../domain/value-objects/OperationPlanId';
import { Logger } from '../../shared/logger/logger';
import { NotFoundError } from '../../shared/errors';
import {
  OperationPlanDTO,
  CreateOperationPlanDTO,
  UpdateOperationPlanDTO,
  PaginatedOperationPlansDTO,
  OperationPlanFilters
} from '../dtos/OperationPlanDTO';
import { OperationPlanMapper } from '../mappers/OperationPlanMapper';

export class OperationPlanService {
  constructor(
    private readonly operationPlanRepo: IOperationPlanRepository,
    private readonly logger: Logger
  ) {}

  /**
   * Create a new operation plan
   */
  async createOperationPlan(dto: CreateOperationPlanDTO): Promise<OperationPlanDTO> {
    this.logger.info('Creating operation plan', { vesselVisitId: dto.vesselVisitId });

    try {
      // Generate new ID
      const id = await this.generateOperationPlanId();

      // Convert DTO to domain entity
      const operationPlan = OperationPlanMapper.toDomain(dto, id);

      // Save to repository
      const savedPlan = await this.operationPlanRepo.save(operationPlan);

      this.logger.info('Operation plan created successfully', { id: savedPlan.getId().getValue() });

      // Convert back to DTO
      return OperationPlanMapper.toDTO(savedPlan);
    } catch (error) {
      this.logger.error('Error creating operation plan', error as Error, { dto });
      throw error;
    }
  }

  /**
   * Get operation plan by ID
   */
  async getOperationPlan(id: string): Promise<OperationPlanDTO> {
    this.logger.info('Fetching operation plan', { id });

    try {
      const operationPlanId = new OperationPlanId(id);
      const operationPlan = await this.operationPlanRepo.findById(operationPlanId);

      if (!operationPlan) {
        throw new NotFoundError('Operation Plan', id);
      }

      return OperationPlanMapper.toDTO(operationPlan);
    } catch (error) {
      this.logger.error('Error fetching operation plan', error as Error, { id });
      throw error;
    }
  }

  /**
   * List operation plans with filters and pagination
   */
  async listOperationPlans(
    filters: OperationPlanFilters,
    pagination: OperationPlanPagination
  ): Promise<PaginatedOperationPlansDTO> {
    this.logger.info('Listing operation plans', { filters, pagination });

    try {
      // Convert DTO filters to domain filters
      const domainFilters: PlanFilters = {
        vesselVisitId: filters.vesselVisitId,
        createdAfter: filters.createdAfter ? new Date(filters.createdAfter) : undefined,
        createdBefore: filters.createdBefore ? new Date(filters.createdBefore) : undefined
      };

      // Fetch from repository
      const operationPlans = await this.operationPlanRepo.findAll(domainFilters, pagination);

      // Count total for pagination
      const total = await this.operationPlanRepo.count(domainFilters);

      // Convert to DTOs
      const data = OperationPlanMapper.toDTOArray(operationPlans);

      return {
        data,
        pagination: {
          page: pagination.page,
          limit: pagination.limit,
          total,
          totalPages: Math.ceil(total / pagination.limit)
        }
      };
    } catch (error) {
      this.logger.error('Error listing operation plans', error as Error, { filters, pagination });
      throw error;
    }
  }

  /**
   * Update an operation plan
   */
  async updateOperationPlan(id: string, dto: UpdateOperationPlanDTO): Promise<OperationPlanDTO> {
    this.logger.info('Updating operation plan', { id, dto });

    try {
      const operationPlanId = new OperationPlanId(id);

      // Fetch existing plan
      const existingPlan = await this.operationPlanRepo.findById(operationPlanId);

      if (!existingPlan) {
        throw new NotFoundError('Operation Plan', id);
      }

      // Update fields if provided
      if (dto.plannedOperations) {
        // Replace all planned operations
        const currentOps = existingPlan.getPlannedOperations();
        
        // Remove all current operations (except the last one to avoid validation error)
        while (currentOps.length > 1) {
          existingPlan.removePlannedOperation(currentOps[0].operationId);
        }

        // Add new operations
        const newOps = dto.plannedOperations.map(op => ({
          operationId: op.operationId,
          cargoType: op.cargoType,
          quantity: op.quantity,
          estimatedDuration: op.estimatedDuration,
          assignedResources: [...op.assignedResources],
          scheduledStart: new Date(op.scheduledStart),
          scheduledEnd: new Date(op.scheduledEnd)
        }));

        // Update the first operation and add the rest
        if (newOps.length > 0) {
          existingPlan.updatePlannedOperation(currentOps[0].operationId, newOps[0]);
          
          for (let i = 1; i < newOps.length; i++) {
            existingPlan.addPlannedOperation(newOps[i]);
          }
        }
      }

      // Save updated plan
      const updatedPlan = await this.operationPlanRepo.update(existingPlan);

      this.logger.info('Operation plan updated successfully', { id });

      return OperationPlanMapper.toDTO(updatedPlan);
    } catch (error) {
      this.logger.error('Error updating operation plan', error as Error, { id, dto });
      throw error;
    }
  }

  /**
   * Delete an operation plan
   */
  async deleteOperationPlan(id: string): Promise<void> {
    this.logger.info('Deleting operation plan', { id });

    try {
      const operationPlanId = new OperationPlanId(id);

      // Check if plan exists
      const existingPlan = await this.operationPlanRepo.findById(operationPlanId);

      if (!existingPlan) {
        throw new NotFoundError('Operation Plan', id);
      }

      // Delete from repository
      await this.operationPlanRepo.delete(operationPlanId);

      this.logger.info('Operation plan deleted successfully', { id });
    } catch (error) {
      this.logger.error('Error deleting operation plan', error as Error, { id });
      throw error;
    }
  }

  /**
   * Generate a new operation plan ID
   * Format: OPL0000001
   */
  private async generateOperationPlanId(): Promise<OperationPlanId> {
    // Get the count of existing plans to generate next ID
    const count = await this.operationPlanRepo.count({});
    const nextNumber = count + 1;
    const id = `OPL${nextNumber.toString().padStart(7, '0')}`;
    return new OperationPlanId(id);
  }
}
