/**
 * Operation Plan Service
 * Application layer service for managing operation plans
 */

import { IOperationPlanRepository, PlanFilters, EnhancedPlanFilters, EnhancedPagination, SortOptions } from '../../domain/repositories/IOperationPlanRepository';
import { OperationPlan } from '../../domain/entities/OperationPlan';
import { OperationPlanId } from '../../domain/value-objects/OperationPlanId';
import { Logger } from '../../shared/logger/logger';
import { NotFoundError, ValidationError } from '../../shared/errors';
import {
  OperationPlanDTO,
  CreateOperationPlanDTO,
  UpdateOperationPlanDTO,
  PaginatedOperationPlansDTO,
  OperationPlanFilters,
  SearchOperationPlansDTO,
  UpdateOperationPlanResponseDTO,
  ResourceWarningDTO,
} from '../dtos/OperationPlanDTO';
import { OperationPlanMapper } from '../mappers/OperationPlanMapper';
import { parseDateDDMMYYYY } from '../../shared/utils/dateParser';
import { OperationPlanValidationService } from './OperationPlanValidationService';
import { AuditLogRepository } from '../../infrastructure/persistence/mongoose/repositories/AuditLogRepository';
import { AuditEventType } from '../../domain/entities/AuditLog';
import { VesselInfoLookupService } from '../../infrastructure/http/VesselInfoLookupService';

const VALID_STATUSES = ['TO_START_NO_DELAY', 'TO_START_DELAYED', 'STARTED', 'COMPLETE'];

export class OperationPlanService {
  private readonly vesselInfoLookup: VesselInfoLookupService;

  constructor(
    private readonly operationPlanRepo: IOperationPlanRepository,
    private readonly logger: Logger
  ) {
    this.vesselInfoLookup = new VesselInfoLookupService(logger);
  }

  /**
   * Create a new operation plan
   */
  async createOperationPlan(dto: CreateOperationPlanDTO): Promise<OperationPlanDTO> {
    this.logger.info('Creating operation plan', { notificationId: dto.notificationId });

    try {
      // Check if plan already exists for this notification
      const existingPlan = await this.operationPlanRepo.findByNotificationId(dto.notificationId);
      if (existingPlan) {
        throw new ValidationError('notificationId', 'An operation plan already exists for this notification');
      }

      // Generate new ID
      const id = await this.generateOperationPlanId();

      // Lookup vessel info from C# backend (US 4.1.3)
      if (!dto.vesselInfo) {
        const vesselInfo = await this.vesselInfoLookup.getVesselInfoByNotificationId(dto.notificationId);
        if (vesselInfo) {
          dto.vesselInfo = vesselInfo;
          this.logger.info('Populated vessel info for plan', {
            notificationId: dto.notificationId,
            vesselInfo
          });
        }
      }

      // Convert DTO to domain entity
      const operationPlan = OperationPlanMapper.toDomain(dto, id);

      // Save to repository
      const savedPlan = await this.operationPlanRepo.save(operationPlan);

      this.logger.info('Operation plan created successfully', { id: savedPlan.getId().getValue() });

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
   * Get operation plan by notification ID
   */
  async getOperationPlanByNotificationId(notificationId: string): Promise<OperationPlanDTO> {
    this.logger.info('Fetching operation plan by notification', { notificationId });

    try {
      const operationPlan = await this.operationPlanRepo.findByNotificationId(notificationId);

      if (!operationPlan) {
        throw new NotFoundError('Operation Plan for notification', notificationId);
      }

      return OperationPlanMapper.toDTO(operationPlan);
    } catch (error) {
      this.logger.error('Error fetching operation plan by notification', error as Error, { notificationId });
      throw error;
    }
  }

  /**
   * List operation plans with filters and pagination
   */
  async listOperationPlans(
    filters: OperationPlanFilters,
    pagination: { page: number; limit: number }
  ): Promise<PaginatedOperationPlansDTO> {
    this.logger.info('Listing operation plans', { filters, pagination });

    try {
      const domainFilters: PlanFilters = {
        notificationId: filters.notificationId,
        createdAfter: filters.createdAfter ? new Date(filters.createdAfter) : undefined,
        createdBefore: filters.createdBefore ? new Date(filters.createdBefore) : undefined
      };

      const operationPlans = await this.operationPlanRepo.findAll(domainFilters, pagination);
      const total = await this.operationPlanRepo.count(domainFilters);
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
   * Search operation plans with advanced filters
   */
  async searchOperationPlans(searchDto: SearchOperationPlansDTO): Promise<PaginatedOperationPlansDTO> {
    this.logger.info('Searching operation plans', { searchDto });

    try {
      const domainFilters: EnhancedPlanFilters = {};

      // Parse dates
      if (searchDto.date) {
        const parsedDate = parseDateDDMMYYYY(searchDto.date, 'date');
        domainFilters.targetDateStart = parsedDate;
        const endDate = new Date(parsedDate);
        endDate.setUTCHours(23, 59, 59, 999);
        domainFilters.targetDateEnd = endDate;
      } else {
        if (searchDto.startDate) {
          domainFilters.targetDateStart = parseDateDDMMYYYY(searchDto.startDate, 'startDate');
        }
        if (searchDto.endDate) {
          const endDate = parseDateDDMMYYYY(searchDto.endDate, 'endDate');
          endDate.setUTCHours(23, 59, 59, 999);
          domainFilters.targetDateEnd = endDate;
        }
      }

      // Validate date range
      if (domainFilters.targetDateStart && domainFilters.targetDateEnd) {
        if (domainFilters.targetDateStart > domainFilters.targetDateEnd) {
          throw new ValidationError('dateRange', 'Start date must be before or equal to end date');
        }
      }

      // Notification filter
      if (searchDto.notificationId) {
        domainFilters.notificationId = searchDto.notificationId.trim();
      }

      // Status filters
      if (searchDto.statuses) {
        const statusArray = searchDto.statuses
          .split(',')
          .map(status => status.trim().toUpperCase())
          .filter(status => status.length > 0);

        const invalidStatuses = statusArray.filter(status => !VALID_STATUSES.includes(status));
        if (invalidStatuses.length > 0) {
          throw new ValidationError(
            'statuses',
            `Invalid status values: ${invalidStatuses.join(', ')}. Allowed values: ${VALID_STATUSES.join(', ')}`
          );
        }

        if (statusArray.length > 0) {
          domainFilters.statuses = statusArray;
        }
      }

      // Operation type filter
      if (searchDto.operationType) {
        domainFilters.operationType = searchDto.operationType;
      }

      // Vessel filters (US 4.1.3)
      if (searchDto.vesselName) {
        domainFilters.vesselName = searchDto.vesselName.trim();
      }
      if (searchDto.vesselIMO) {
        domainFilters.vesselIMO = searchDto.vesselIMO.trim();
      }

      // Assigned resources filter (US 4.1.3)
      if (searchDto.assignedResources) {
        const resourcesArray = searchDto.assignedResources
          .split(',')
          .map(r => r.trim())
          .filter(r => r.length > 0);
        if (resourcesArray.length > 0) {
          domainFilters.assignedResources = resourcesArray;
        }
      }

      // Sort options
      const sortOptions: SortOptions | undefined = searchDto.sortBy ? {
        field: searchDto.sortBy,
        order: searchDto.sortOrder || 'asc'
      } : undefined;

      // Pagination
      const page = searchDto.page && searchDto.page >= 1 ? searchDto.page : 1;
      const limit = searchDto.limit && searchDto.limit >= 1 && searchDto.limit <= 100 ? searchDto.limit : 20;

      const pagination: EnhancedPagination = {
        page,
        limit,
        sortBy: sortOptions
      };

      const operationPlans = await this.operationPlanRepo.findAll(domainFilters, pagination);
      const total = await this.operationPlanRepo.count(domainFilters);
      const data = OperationPlanMapper.toDTOArray(operationPlans);

      this.logger.info('Search completed', { resultCount: data.length, total, page });

      return {
        data,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      this.logger.error('Error searching operation plans', error as Error, { searchDto });
      throw error;
    }
  }

  /**
   * Update an operation plan with validation and audit logging (US 4.1.4)
   * Returns warnings for resource conflicts without blocking the update
   */
  async updateOperationPlanWithValidation(
    id: string,
    dto: UpdateOperationPlanDTO,
    token?: string
  ): Promise<UpdateOperationPlanResponseDTO> {
    this.logger.info('Updating operation plan with validation', { id, reasonForChange: dto.reasonForChange });

    try {
      const operationPlanId = new OperationPlanId(id);
      const existingPlan = await this.operationPlanRepo.findById(operationPlanId);

      if (!existingPlan) {
        throw new NotFoundError('Operation Plan', id);
      }

      // Validate operations and collect warnings
      let warnings: ResourceWarningDTO[] = [];
      if (dto.operations && dto.operations.length > 0) {
        const validationService = new OperationPlanValidationService();
        warnings = await validationService.validateOperations(dto.operations, token);

        this.logger.info('Validation completed', {
          warningCount: warnings.length,
          warnings: warnings.map(w => w.code)
        });
      }

      // Perform the update
      let planDTO: OperationPlanDTO;
      if (dto.operations && dto.operations.length > 0) {
        const operations = dto.operations.map(op => ({
          type: op.type as any,
          containerIso: op.containerIso,
          sequenceNumber: op.sequenceNumber,
          startTime: new Date(op.startTime),
          endTime: new Date(op.endTime),
          status: op.status as any,
          assignedCrane: op.assignedCrane,
          assignedStaff: op.assignedStaff
        }));

        const updatedPlan = new OperationPlan({
          id: operationPlanId,
          notificationId: existingPlan.getNotificationId(),
          operations,
          metadata: existingPlan.getMetadata(),
          createdAt: existingPlan.getCreatedAt()
        });

        const savedPlan = await this.operationPlanRepo.update(updatedPlan);
        planDTO = OperationPlanMapper.toDTO(savedPlan);
      } else {
        planDTO = OperationPlanMapper.toDTO(existingPlan);
      }

      // Create audit log entry
      const changeDate = new Date().toISOString();
      try {
        const auditLogRepo = new AuditLogRepository();
        await auditLogRepo.create({
          eventType: AuditEventType.RESOURCE_UPDATED,
          userId: dto.authorId,
          username: dto.authorEmail,
          action: 'UPDATE_OPERATION_PLAN',
          resourceType: 'OperationPlan',
          resourceId: id,
          result: 'success',
          metadata: {
            reasonForChange: dto.reasonForChange,
            changeDate: changeDate,
            warningCount: warnings.length,
            warnings: warnings.map(w => w.code),
          },
        });
        this.logger.info('Audit log created for operation plan update', { planId: id });
      } catch (auditError) {
        // Audit logging failures should not block the update
        this.logger.error('Failed to create audit log', auditError as Error);
      }

      this.logger.info('Operation plan updated successfully with validation', { id, warningCount: warnings.length });

      return {
        plan: planDTO,
        warnings,
        auditInfo: {
          changeDate,
          authorId: dto.authorId,
          reasonForChange: dto.reasonForChange,
        },
      };
    } catch (error) {
      this.logger.error('Error updating operation plan with validation', error as Error, { id, dto });
      throw error;
    }
  }

  /**
   * Update an operation plan (legacy method - no validation)
   */
  async updateOperationPlan(id: string, dto: UpdateOperationPlanDTO): Promise<OperationPlanDTO> {
    this.logger.info('Updating operation plan', { id, dto });

    try {
      const operationPlanId = new OperationPlanId(id);
      const existingPlan = await this.operationPlanRepo.findById(operationPlanId);

      if (!existingPlan) {
        throw new NotFoundError('Operation Plan', id);
      }

      // If operations are provided, we need to recreate the plan with new operations
      if (dto.operations && dto.operations.length > 0) {
        const operations = dto.operations.map(op => ({
          type: op.type as any,
          containerIso: op.containerIso,
          sequenceNumber: op.sequenceNumber,
          startTime: new Date(op.startTime),
          endTime: new Date(op.endTime),
          status: op.status as any,
          assignedCrane: op.assignedCrane,
          assignedStaff: op.assignedStaff
        }));

        const updatedPlan = new OperationPlan({
          id: operationPlanId,
          notificationId: existingPlan.getNotificationId(),
          operations,
          metadata: existingPlan.getMetadata(),
          createdAt: existingPlan.getCreatedAt()
        });

        const savedPlan = await this.operationPlanRepo.update(updatedPlan);
        this.logger.info('Operation plan updated successfully', { id });
        return OperationPlanMapper.toDTO(savedPlan);
      }

      return OperationPlanMapper.toDTO(existingPlan);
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
      const existingPlan = await this.operationPlanRepo.findById(operationPlanId);

      if (!existingPlan) {
        throw new NotFoundError('Operation Plan', id);
      }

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
   * Uses findMaxId to ensure unique IDs even after deletions
   */
  private async generateOperationPlanId(): Promise<OperationPlanId> {
    // Find the maximum existing ID number
    const maxId = await this.operationPlanRepo.findMaxId();
    
    let nextNumber: number;
    if (maxId) {
      // Extract the number from the ID (e.g., "OPL0000003" -> 3)
      const match = maxId.match(/^OPL(\d+)$/);
      if (match) {
        nextNumber = parseInt(match[1], 10) + 1;
      } else {
        // Fallback to count + 1 if ID format is unexpected
        const count = await this.operationPlanRepo.count({});
        nextNumber = count + 1;
      }
    } else {
      // No operation plans exist, start from 1
      nextNumber = 1;
    }
    
    const id = `OPL${nextNumber.toString().padStart(7, '0')}`;
    return new OperationPlanId(id);
  }
}
