/**
 * Operation Plan Service
 * Application layer service for managing operation plans
 * Orchestrates use cases and coordinates between domain and infrastructure
 */

import { IOperationPlanRepository, PlanFilters, OperationPlanPagination, EnhancedPlanFilters, EnhancedPagination, SortOptions, PlanStatus } from '../../domain/repositories';
import { OperationPlan } from '../../domain/entities/OperationPlan';
import { OperationPlanId } from '../../domain/value-objects/OperationPlanId';
import { Logger } from '../../shared/logger/logger';
import { NotFoundError, BusinessRuleError, ValidationError } from '../../shared/errors';
import { IVvnApiClient } from '../../domain/services/IVvnApiClient';
import { GeneratePlanUseCase } from './scheduling/GeneratePlanUseCase';
import { GeneratePlanRequestDTO } from '../dtos/SchedulingDTO';
import { VesselVisitNotification } from '../../domain/entities/VesselVisitNotification';
import {
  OperationPlanDTO,
  CreateOperationPlanDTO,
  UpdateOperationPlanDTO,
  PaginatedOperationPlansDTO,
  OperationPlanFilters,
  SearchOperationPlansDTO
} from '../dtos/OperationPlanDTO';
import { OperationPlanMapper } from '../mappers/OperationPlanMapper';
import { parseDateDDMMYYYY } from '../../shared/utils/dateParser';

export class OperationPlanService {
  constructor(
    private readonly operationPlanRepo: IOperationPlanRepository,
    private readonly vvnApiClient: IVvnApiClient,
    private readonly generatePlanUseCase: GeneratePlanUseCase,
    private readonly logger: Logger
  ) { }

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
   * Search and list operation plans with advanced filters
   * Supports date range, vessel, dock, and status filtering with sorting and pagination
   * 
   * @param searchDto - Search parameters including filters, sort options, and pagination
   * @returns Paginated operation plans matching the search criteria
   * @throws ValidationError if date format is invalid or parameters are out of range
   */
  async searchOperationPlans(
    searchDto: SearchOperationPlansDTO
  ): Promise<PaginatedOperationPlansDTO> {
    this.logger.info('Searching operation plans', { searchDto });

    try {
      // Parse and validate SearchOperationPlansDTO
      const domainFilters: EnhancedPlanFilters = {};

      // Convert DD-MM-YYYY dates to Date objects
      if (searchDto.date) {
        // Single date - use as both start and end
        const parsedDate = parseDateDDMMYYYY(searchDto.date, 'date');
        domainFilters.targetDateStart = parsedDate;
        
        // Set end date to end of day
        const endDate = new Date(parsedDate);
        endDate.setUTCHours(23, 59, 59, 999);
        domainFilters.targetDateEnd = endDate;
      } else {
        // Date range
        if (searchDto.startDate) {
          domainFilters.targetDateStart = parseDateDDMMYYYY(searchDto.startDate, 'startDate');
        }
        if (searchDto.endDate) {
          const endDate = parseDateDDMMYYYY(searchDto.endDate, 'endDate');
          // Set to end of day
          endDate.setUTCHours(23, 59, 59, 999);
          domainFilters.targetDateEnd = endDate;
        }
      }

      // Validate date range
      if (domainFilters.targetDateStart && domainFilters.targetDateEnd) {
        if (domainFilters.targetDateStart > domainFilters.targetDateEnd) {
          throw new ValidationError(
            'dateRange',
            'Start date must be before or equal to end date'
          );
        }
      }

      // Transform vessel filters
      if (searchDto.vesselId) {
        domainFilters.vesselId = searchDto.vesselId.trim();
      }
      if (searchDto.vesselName) {
        domainFilters.vesselName = searchDto.vesselName.trim();
      }

      // Transform dock filters (comma-separated to array)
      if (searchDto.dockIds) {
        const dockIdsArray = searchDto.dockIds
          .split(',')
          .map(id => id.trim())
          .filter(id => id.length > 0);
        
        if (dockIdsArray.length > 0) {
          domainFilters.dockIds = dockIdsArray;
        }
      }

      // Transform status filters (comma-separated to array)
      if (searchDto.statuses) {
        const statusArray = searchDto.statuses
          .split(',')
          .map(status => status.trim().toUpperCase())
          .filter(status => status.length > 0);
        
        // Validate status values
        const validStatuses = Object.values(PlanStatus);
        const invalidStatuses = statusArray.filter(
          status => !validStatuses.includes(status as PlanStatus)
        );
        
        if (invalidStatuses.length > 0) {
          throw new ValidationError(
            'statuses',
            `Invalid status values: ${invalidStatuses.join(', ')}. Allowed values: ${validStatuses.join(', ')}`
          );
        }
        
        if (statusArray.length > 0) {
          domainFilters.statuses = statusArray as PlanStatus[];
        }
      }

      // Transform sort options
      const sortOptions: SortOptions | undefined = searchDto.sortBy ? {
        field: searchDto.sortBy,
        order: searchDto.sortOrder || 'asc'
      } : undefined;

      // Validate and set pagination parameters
      const page = searchDto.page && searchDto.page >= 1 ? searchDto.page : 1;
      const limit = searchDto.limit && searchDto.limit >= 1 && searchDto.limit <= 100 
        ? searchDto.limit 
        : 20;

      const pagination: EnhancedPagination = {
        page,
        limit,
        sortBy: sortOptions
      };

      // Call repository with enhanced filters
      const operationPlans = await this.operationPlanRepo.findAll(domainFilters, pagination);

      // Count total for pagination
      const total = await this.operationPlanRepo.count(domainFilters);

      // Convert to DTOs
      const data = OperationPlanMapper.toDTOArray(operationPlans);

      // Return paginated results with metadata
      const result: PaginatedOperationPlansDTO = {
        data,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      };

      this.logger.info('Search completed', {
        resultCount: data.length,
        total,
        page,
        filters: domainFilters
      });

      return result;
    } catch (error) {
      this.logger.error('Error searching operation plans', error as Error, { searchDto });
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
   * Get missing operation plans for a specific date
   */
  async getMissingOperationPlans(date: Date, token?: string): Promise<VesselVisitNotification[]> {
    const formattedDate = date.toISOString().split('T')[0];
    this.logger.info('Checking for missing operation plans', { date: formattedDate });

    try {
      // 1. Fetch all VVNs for the date
      const vvns = await this.vvnApiClient.getVvnsByDate(date, token);

      if (vvns.length === 0) {
        return [];
      }

      // 2. Fetch all Operation Plans for the date range (start to end of day)
      const startOfDay = new Date(date);
      startOfDay.setUTCHours(0, 0, 0, 0);
      const endOfDay = new Date(date);
      endOfDay.setUTCHours(23, 59, 59, 999);

      // Note: We are filtering by creation date or maybe we should filter by targetDate?
      // The current repository filter supports createdAfter/Before. 
      // If OperationPlan entity has targetDate, we should use that, but repository might not verify it yet.
      // Assuming naive approach: list all plans and filtering in memory if repo doesn't support targetDate filter.
      // Ideally repo should support targetDate filter. For now, let's fetch by vesselVisitId loop or fetch all.
      // Fetching all for the day is risky if createdDate != targetDate.

      // Better approach: For each VVN, check if a plan exists.
      // Or fetch all plans and build a set of vesselVisitIds.
      const allPlans = await this.operationPlanRepo.findAll({}, { page: 1, limit: 1000 }); // Pagination bypass

      const existingPlanVvnIds = new Set(
        allPlans.map(plan => plan.getVesselVisitId())
      );

      // 3. Filter VVNs that don't have a plan
      const missingVvns = vvns.filter(vvn => !existingPlanVvnIds.has(vvn.getId()));

      this.logger.info(`Found ${missingVvns.length} missing plans for ${formattedDate}`);
      return missingVvns;

    } catch (error) {
      this.logger.error('Error fetching missing plans', error as Error, { date: formattedDate });
      throw error;
    }
  }

  /**
   * Regenerate operation plans for a specific date
   * This will overwrite existing plans for the day
   */
  async regenerateOperationPlans(
    date: Date,
    algorithmType: 'simple' | 'optimal',
    author: { id: string; name: string },
    token?: string
  ): Promise<void> {
    const formattedDate = date.toISOString().split('T')[0];
    this.logger.info('Regenerating operation plans', { date: formattedDate, algorithmType });

    try {
      // 1. Generate the master schedule for the day
      const generateRequest: GeneratePlanRequestDTO = {
        targetDate: formattedDate,
        algorithmType: algorithmType,
        authorId: author.id,
        authorName: author.name
      };

      const scheduledPlan = await this.generatePlanUseCase.execute(generateRequest, token);

      // 2. Fetch VVNs to map operations back to VVN IDs
      const vvns = await this.vvnApiClient.getVvnsByDate(date, token);

      // Create a map of operationId -> vvnId
      const opToVvnMap = new Map<string, string>();
      vvns.forEach(vvn => {
        vvn.getCargoOperations().forEach(op => {
          opToVvnMap.set(op.operationId, vvn.getId());
        });
      });

      // 3. Group planned operations by VVN
      const operationsByVvn = new Map<string, any[]>();

      scheduledPlan.plannedOperations.forEach(op => {
        const vvnId = opToVvnMap.get(op.operationId);
        if (vvnId) {
          if (!operationsByVvn.has(vvnId)) {
            operationsByVvn.set(vvnId, []);
          }
          operationsByVvn.get(vvnId)?.push(op);
        } else {
          this.logger.warn(`Operation ${op.operationId} could not be mapped to any VVN`);
        }
      });

      // 4. Create/Update plans for each VVN
      for (const [vvnId, operations] of operationsByVvn.entries()) {
        await this.saveVvnPlan(vvnId, date, operations, author, algorithmType);
      }

      this.logger.info('Regeneration complete');

    } catch (error) {
      this.logger.error('Error regenerating plans', error as Error, { date: formattedDate });
      throw error;
    }
  }

  /**
   * Helper to save a plan for a single VVN
   */
  private async saveVvnPlan(
    vvnId: string,
    date: Date,
    operations: any[],
    author: { id: string; name: string },
    algorithmUsed: string
  ): Promise<void> {
    // Check if plan exists
    const existingPlan = await this.operationPlanRepo.findByVesselVisitId(vvnId);

    if (existingPlan) {
      // Update logic: Replace operations
      // We'll use the domain logic to update operations. 
      // Ideally we should have a method to ReplaceAllOperations on the entity.
      // For now, we deleted and recreate? Or we can use the update logic from before.
      // Since updateOperationPlan takes DTO, we can reuse it if we map.
      // But let's do it directly on entity to avoid overhead.

      // Actually, easiest is to delete and create new to avoid complex diffing
      await this.operationPlanRepo.delete(existingPlan.getId());
    }

    // Create new plan
    const newId = await this.generateOperationPlanId();

    // Convert operations to domain format
    const domainOps = operations.map(op => ({
      operationId: op.operationId,
      cargoType: op.cargoType,
      quantity: op.quantity,
      estimatedDuration: op.estimatedDuration,
      assignedResources: op.assignedResources,
      scheduledStart: new Date(op.scheduledStart),
      scheduledEnd: new Date(op.scheduledEnd)
    }));

    const plan = new OperationPlan({
      id: newId,
      vesselVisitId: vvnId,
      targetDate: date,
      metadata: {
        creationDate: new Date(),
        author: author.name,
        authorId: author.id,
        algorithmUsed: algorithmUsed
      },
      plannedOperations: domainOps
    });

    await this.operationPlanRepo.save(plan);
  }

  /**
   * Generate a new operation plan ID
   * Format: OPL0000001
   */
  private async generateOperationPlanId(): Promise<OperationPlanId> {
    // Get the count of existing plans to generate next ID
    const count = await this.operationPlanRepo.count({});
    const randomSuffix = Math.floor(Math.random() * 1000000).toString().padStart(6, '0');
    // Using random strategy to avoid concurrency issues for now, or fetch count properly.
    // The previous implementation used count + 1 which is risky in loop.
    // Let's stick to count + random or just count + 1 if we await sequentially.
    const nextNumber = count + 1 + Math.floor(Math.random() * 1000);
    const id = `OPL${nextNumber.toString().padStart(7, '0')}`;
    return new OperationPlanId(id);
  }
}
