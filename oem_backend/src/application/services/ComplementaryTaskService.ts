/**
 * Complementary Task Service
 * Application layer service for managing complementary tasks
 * Orchestrates use cases and coordinates between domain and infrastructure
 */

import {
  IComplementaryTaskRepository,
  IVesselVisitExecutionRepository,
  TaskFilters as DomainTaskFilters,
  ComplementaryTaskPagination,
  TaskEfficiencyStatistics
} from '../../domain/repositories';
import { ComplementaryTask } from '../../domain/entities/ComplementaryTask';
import { VesselVisitExecutionId } from '../../domain/value-objects/VesselVisitExecutionId';
import { DateTimeRange } from '../../domain/value-objects/DateTimeRange';
import { Logger } from '../../shared/logger/logger';
import { NotFoundError } from '../../shared/errors';
import {
  ComplementaryTaskDTO,
  CreateComplementaryTaskDTO,
  UpdateComplementaryTaskDTO,
  PaginatedComplementaryTasksDTO,
  ComplementaryTaskFilters,
  EfficiencyImpactDTO,
  TaskEfficiencyImpactDTO
} from '../dtos/ComplementaryTaskDTO';
import { ComplementaryTaskMapper } from '../mappers/ComplementaryTaskMapper';

export class ComplementaryTaskService {
  constructor(
    private readonly taskRepo: IComplementaryTaskRepository,
    private readonly vveRepo: IVesselVisitExecutionRepository,
    private readonly logger: Logger
  ) { }

  /**
   * Create a new complementary task
   */
  async createTask(dto: CreateComplementaryTaskDTO): Promise<ComplementaryTaskDTO> {
    this.logger.info('Creating complementary task', { vesselVisitExecutionId: dto.vesselVisitExecutionId });

    try {
      // Validate vessel visit execution exists
      const vveId = new VesselVisitExecutionId(dto.vesselVisitExecutionId);
      const vve = await this.vveRepo.findById(vveId);

      if (!vve) {
        throw new NotFoundError('Vessel Visit Execution', dto.vesselVisitExecutionId);
      }

      // Auto-generate ID if not provided
      if (!dto.id) {
        dto.id = 'CTASK' + Math.floor(1000000 + Math.random() * 9000000).toString();
      }

      // Convert DTO to domain entity
      const task = ComplementaryTaskMapper.toDomain(dto);

      // Save to repository
      const savedTask = await this.taskRepo.save(task);

      this.logger.info('Complementary task created successfully', { id: savedTask.getId() });

      // Convert back to DTO
      return ComplementaryTaskMapper.toDTO(savedTask);
    } catch (error) {
      this.logger.error('Error creating complementary task', error as Error, { dto });
      throw error;
    }
  }

  /**
   * Get complementary task by ID
   */
  async getTask(id: string): Promise<ComplementaryTaskDTO> {
    this.logger.info('Fetching complementary task', { id });

    try {
      const task = await this.taskRepo.findById(id);

      if (!task) {
        throw new NotFoundError('Complementary Task', id);
      }

      return ComplementaryTaskMapper.toDTO(task);
    } catch (error) {
      this.logger.error('Error fetching complementary task', error as Error, { id });
      throw error;
    }
  }

  /**
   * List complementary tasks with filters and pagination
   */
  async listTasks(
    filters: ComplementaryTaskFilters,
    pagination: ComplementaryTaskPagination
  ): Promise<PaginatedComplementaryTasksDTO> {
    this.logger.info('Listing complementary tasks', { filters, pagination });

    try {
      // Convert DTO filters to domain filters
      const domainFilters: DomainTaskFilters = {
        vesselVisitExecutionId: filters.vesselVisitExecutionId ? new VesselVisitExecutionId(filters.vesselVisitExecutionId) : undefined,
        categoryId: filters.categoryId,
        status: filters.status as any,
        createdAfter: filters.createdAfter ? new Date(filters.createdAfter) : undefined,
        createdBefore: filters.createdBefore ? new Date(filters.createdBefore) : undefined
      };

      // Fetch from repository
      const tasks = await this.taskRepo.findAll(domainFilters, pagination);

      // Count total for pagination
      const total = await this.taskRepo.count(domainFilters);

      // Convert to DTOs
      const data = ComplementaryTaskMapper.toDTOArray(tasks);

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
      this.logger.error('Error listing complementary tasks', error as Error, { filters, pagination });
      throw error;
    }
  }

  /**
   * Update a complementary task
   */
  async updateTask(id: string, dto: UpdateComplementaryTaskDTO): Promise<ComplementaryTaskDTO> {
    this.logger.info('Updating complementary task', { id, dto });

    try {
      // Fetch existing task
      const existingTask = await this.taskRepo.findById(id);

      if (!existingTask) {
        throw new NotFoundError('Complementary Task', id);
      }

      // Update fields if provided
      if (dto.duration !== undefined) {
        existingTask.updateDuration(dto.duration);
      }

      if (dto.status) {
        existingTask.updateStatus(dto.status as any);
      }

      if (dto.observations) {
        existingTask.addObservation(dto.observations);
      }

      // Note: description and resourcesUsed cannot be updated directly in the domain entity
      // If needed, this would require adding update methods to the entity

      // Save updated task
      const updatedTask = await this.taskRepo.update(existingTask);

      this.logger.info('Complementary task updated successfully', { id });

      return ComplementaryTaskMapper.toDTO(updatedTask);
    } catch (error) {
      this.logger.error('Error updating complementary task', error as Error, { id, dto });
      throw error;
    }
  }

  /**
   * Get efficiency impact analytics
   */
  async getEfficiencyImpact(startDate: string, endDate: string): Promise<EfficiencyImpactDTO> {
    this.logger.info('Fetching efficiency impact', { startDate, endDate });

    try {
      const timeRange = new DateTimeRange(new Date(startDate), new Date(endDate));

      // Fetch statistics from repository
      // Note: This method needs to be implemented in the repository
      // For now, we'll return a placeholder implementation
      const statistics: TaskEfficiencyStatistics[] = [];

      // Calculate totals
      const totalTasksDuration = statistics.reduce((sum: number, stat: TaskEfficiencyStatistics) => sum + stat.totalDuration, 0);

      // For now, we'll estimate total operations duration as 10x tasks duration
      // This should be replaced with actual data from vessel visit executions
      const totalOperationsDuration = totalTasksDuration * 10;

      // Calculate efficiency ratio (tasks duration as percentage of operations duration)
      const efficiencyRatio = totalOperationsDuration > 0
        ? (totalTasksDuration / totalOperationsDuration) * 100
        : 0;

      // Convert to DTO
      const impactsDTO: TaskEfficiencyImpactDTO[] = statistics.map((stat: TaskEfficiencyStatistics) => ({
        categoryId: stat.categoryId,
        categoryName: stat.categoryName,
        totalTasks: stat.totalTasks,
        totalDuration: stat.totalDuration,
        averageDuration: stat.averageDuration,
        completionRate: stat.completionRate,
        impactOnOperations: this.calculateImpactDescription(stat.totalDuration, totalOperationsDuration)
      }));

      return {
        timeRange: {
          start: timeRange.getStart().toISOString(),
          end: timeRange.getEnd().toISOString()
        },
        impacts: impactsDTO,
        totalTasksDuration,
        totalOperationsDuration,
        efficiencyRatio: Math.round(efficiencyRatio * 100) / 100 // Round to 2 decimal places
      };
    } catch (error) {
      this.logger.error('Error fetching efficiency impact', error as Error, { startDate, endDate });
      throw error;
    }
  }

  /**
   * Calculate impact description based on statistics
   */
  private calculateImpactDescription(taskDuration: number, totalOperationsDuration: number): string {
    const impactPercentage = totalOperationsDuration > 0
      ? (taskDuration / totalOperationsDuration) * 100
      : 0;

    if (impactPercentage < 5) {
      return 'Minimal impact on operations';
    } else if (impactPercentage < 15) {
      return 'Low impact on operations';
    } else if (impactPercentage < 30) {
      return 'Moderate impact on operations';
    } else {
      return 'Significant impact on operations';
    }
  }
}
