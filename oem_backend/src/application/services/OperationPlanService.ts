/**
 * Operation Plan Service
 * Application layer service for managing operation plans
 */

import { IOperationPlanRepository, PlanFilters, EnhancedPlanFilters, EnhancedPagination, SortOptions } from '../../domain/repositories/IOperationPlanRepository';
import { OperationPlan } from '../../domain/entities/OperationPlan';
import { OperationPlanId } from '../../domain/value-objects/OperationPlanId';
import { Logger } from '../../shared/logger/logger';
import { NotFoundError, ValidationError, BusinessRuleError } from '../../shared/errors';
import { IVvnApiClient } from '../../domain/services/IVvnApiClient';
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
    private readonly logger: Logger,
    private readonly vvnService?: IVvnApiClient // Optional for backward compatibility, but required for correct regeneration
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
   * Validate operation plan changes without saving (US 4.1.4)
   * Returns warnings for resource conflicts without persisting changes
   * Used for validate-before-save flow
   */
  async validateOperationPlanChanges(
    id: string,
    dto: UpdateOperationPlanDTO,
    token?: string
  ): Promise<{ warnings: ResourceWarningDTO[] }> {
    this.logger.info('Validating operation plan changes (no save)', { id });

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

        this.logger.info('Validation completed (no save)', {
          warningCount: warnings.length,
          warnings: warnings.map(w => w.code)
        });
      }

      return { warnings };
    } catch (error) {
      this.logger.error('Error validating operation plan changes', error as Error, { id, dto });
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
   * Regenerate all operation plans for a specific date (US 4.1.5)
   * Deletes existing plans for the date and generates new ones using the selected algorithm
   */
  async regeneratePlansForDate(
    date: string,
    algorithmType: string,
    authorId: string,
    authorEmail: string,
    authorName: string
  ): Promise<{ message: string; plansDeleted: number; plansCreated: number }> {
    this.logger.info('Regenerating plans for date', { date, algorithmType, authorId });

    try {
      // Parse date from DD-MM-YYYY format
      const parsedDate = parseDateDDMMYYYY(date, 'date');

      // Set date range for the entire day
      const startOfDay = new Date(parsedDate);
      startOfDay.setUTCHours(0, 0, 0, 0);

      const endOfDay = new Date(parsedDate);
      endOfDay.setUTCHours(23, 59, 59, 999);

      // Find all existing plans for this date
      const existingPlans = await this.operationPlanRepo.findAll({
        targetDateStart: startOfDay,
        targetDateEnd: endOfDay
      } as EnhancedPlanFilters, { page: 1, limit: 1000 });

      this.logger.info(`Found ${existingPlans.length} existing plans to delete for ${date}`);

      // Delete all existing plans
      let deletedCount = 0;
      for (const plan of existingPlans) {
        await this.operationPlanRepo.delete(plan.getId());
        deletedCount++;
      }

      this.logger.info(`Deleted ${deletedCount} existing plans for ${date}`);

      // Generate new plans by calling IARTI scheduling service
      // Convert date to YYYY-MM-DD format for IARTI
      const [day, month, year] = date.split('-');
      const iartiDate = `${year}-${month}-${day}`;

      // Call IARTI to generate new plans
      const iartiBaseUrl = process.env.IARTI_BASE_URL || 'http://localhost:5050';

      // Map algorithm type to IARTI endpoint
      let iartiEndpoint: string;

      switch (algorithmType) {
        case 'optimal':
          iartiEndpoint = '/api/iarti/schedule-optimal';
          break;
        case 'heuristic':
          iartiEndpoint = '/api/iarti/schedule-rc-dspt';
          break;
        case 'genetic':
          iartiEndpoint = '/api/iarti/schedule-rc-genetic';
          break;
        case 'simple':
        case 'automatic':
        default:
          iartiEndpoint = '/api/iarti/schedule';
          break;
      }

      const iartiUrl = `${iartiBaseUrl}${iartiEndpoint}`;

      this.logger.info('Calling IARTI to generate new plans', {
        iartiUrl,
        iartiDate,
        algorithmType,
        author: authorName
      });

      try {
        const response = await fetch(iartiUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            date: iartiDate
          })
        });

        if (!response.ok) {
          throw new Error(`IARTI service returned ${response.status}: ${response.statusText}`);
        }

        const responseData = await response.json() as any;

        // IARTI returns 'schedule' not 'plans'
        const scheduleItems = responseData.schedule || [];
        this.logger.info(`IARTI generated ${scheduleItems.length} scheduled operations`);

        if (scheduleItems.length === 0) {
          this.logger.warn('IARTI returned empty schedule', { date, algorithmType });
          return {
            message: `No plans generated for ${date} - IARTI returned empty schedule`,
            plansDeleted: deletedCount,
            plansCreated: 0
          };
        }

        // Group operations by vesselIMO to create one plan per vessel
        const operationsByVessel = new Map<string, any[]>();

        for (const item of scheduleItems) {
          const vesselIMO = item.vesselIMO;
          if (!operationsByVessel.has(vesselIMO)) {
            operationsByVessel.set(vesselIMO, []);
          }
          operationsByVessel.get(vesselIMO)!.push(item);
        }

        this.logger.info(`Grouped operations for ${operationsByVessel.size} vessels`);

        // Fetch actual VVNs for this date to link with plans
        const vvnMap = new Map<string, string>(); // IMO -> NotificationID
        if (this.vvnService) {
          try {
            const vvns = await this.vvnService.getVvnsByDate(parsedDate);
            this.logger.info(`Fetched ${vvns.length} VVNs from backend for ${date}`);

            for (const vvn of vvns) {
              // Based on VvnRestClient, getVesselId() corresponds to vesselIMO
              if (vvn.getVesselId()) {
                vvnMap.set(vvn.getVesselId(), vvn.getId());
              }
            }
          } catch (vvnError) {
            this.logger.error('Failed to fetch VVNs for date', vvnError as Error);
          }
        } else {
          this.logger.warn('IVvnApiClient not provided to OperationPlanService, using temporary IDs');
        }

        // Create operation plans for each vessel
        let createdCount = 0;
        for (const [vesselIMO, operations] of operationsByVessel) {
          try {
            // Find notification ID for this vessel on the target date
            // Try to find real notification ID from VVN service, fallback to generated one
            let notificationId = vvnMap.get(vesselIMO);

            if (!notificationId) {
              this.logger.warn(`Could not find VVN for vessel ${vesselIMO} on ${date}, using fallback ID`);
              notificationId = `TEMP-${vesselIMO}-${date}`;
            }

            this.logger.info('Creating operation plan', { vesselIMO, notificationId, operationCount: operations.length });

            // Sort operations by startTime
            operations.sort((a, b) => a.startTime - b.startTime);

            // Map IARTI operations to our format
            const mappedOperations = operations.map((op, index) => ({
              type: 'LOADING' as const, // Default type - should be determined from data
              containerIso: `CONTAINER-${index + 1}`, // Placeholder
              sequenceNumber: index + 1,
              startTime: new Date(parsedDate.getTime() + op.startTime * 60000).toISOString(),
              endTime: new Date(parsedDate.getTime() + op.endTime * 60000).toISOString(),
              status: 'TO_START_NO_DELAY' as const,
              assignedCrane: op.assignedCranes?.[0] || 'CRANE-1',
              assignedStaff: [op.assignedStaff].filter(Boolean)
            }));

            await this.createOperationPlan({
              notificationId,
              operations: mappedOperations,
              metadata: {
                author: authorName,
                authorId: authorId,
                authorEmail: authorEmail,
                algorithmUsed: algorithmType
              }
            });

            createdCount++;
          } catch (createError: any) {
            this.logger.error('Failed to create plan for vessel', createError, { vesselIMO });
          }
        }

        this.logger.info('Regeneration complete', {
          date,
          plansDeleted: deletedCount,
          plansCreated: createdCount
        });

        return {
          message: `Successfully regenerated ${createdCount} plans for ${date}`,
          plansDeleted: deletedCount,
          plansCreated: createdCount
        };

      } catch (iartiError: any) {
        this.logger.error('IARTI scheduling service error', iartiError);

        // Provide more helpful error messages
        let errorMsg = 'IARTI service unavailable';
        if (iartiError.cause?.code === 'ECONNREFUSED') {
          errorMsg = `Could not connect to IARTI service at ${iartiUrl}. Please verify the service is running.`;
        } else if (iartiError.message) {
          errorMsg = iartiError.message;
        }

        throw new BusinessRuleError(`Failed to generate new plans: ${errorMsg}`);
      }

    } catch (error) {
      this.logger.error('Error regenerating plans for date', error as Error, { date, algorithmType });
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
