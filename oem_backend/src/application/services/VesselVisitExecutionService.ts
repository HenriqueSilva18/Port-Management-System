/**
 * Vessel Visit Execution Service
 * Application layer service for managing vessel visit executions
 * Orchestrates use cases and coordinates between domain and infrastructure
 */

import {
  IVesselVisitExecutionRepository,
  IOperationPlanRepository,
  ExecutionFilters,
  VesselVisitExecutionPagination
} from '../../domain/repositories';
import { VesselVisitExecution } from '../../domain/entities/VesselVisitExecution';
import { VesselVisitExecutionId } from '../../domain/value-objects/VesselVisitExecutionId';
import { OperationPlanId } from '../../domain/value-objects/OperationPlanId';
import { Logger } from '../../shared/logger/logger';
import { NotFoundError, BusinessRuleError } from '../../shared/errors';
import {
  VesselVisitExecutionDTO,
  CreateVesselVisitExecutionDTO,
  UpdateVesselVisitExecutionDTO,
  RecordArrivalDTO,
  RecordDepartureDTO,
  ComparisonResultDTO,
  PaginatedVesselVisitExecutionsDTO,
  VesselVisitExecutionFilters
} from '../dtos/VesselVisitExecutionDTO';
import { VesselVisitExecutionMapper } from '../mappers/VesselVisitExecutionMapper';

export class VesselVisitExecutionService {
  constructor(
    private readonly vveRepo: IVesselVisitExecutionRepository,
    private readonly operationPlanRepo: IOperationPlanRepository,
    private readonly logger: Logger
  ) { }

  /**
   * Create a new vessel visit execution
   */
  async createExecution(dto: CreateVesselVisitExecutionDTO, author: string): Promise<VesselVisitExecutionDTO> {
    this.logger.info('Creating vessel visit execution', { vesselId: dto.vesselId, author });

    try {
      // Validate operation plan exists if provided
      if (dto.operationPlanId) {
        const planId = new OperationPlanId(dto.operationPlanId);
        const plan = await this.operationPlanRepo.findById(planId);

        if (!plan) {
          throw new NotFoundError('Operation Plan', dto.operationPlanId);
        }
      }

      // Generate new ID
      const id = await this.generateVesselVisitExecutionId();

      // Convert DTO to domain entity
      const execution = VesselVisitExecutionMapper.toDomain(dto, id, author);

      // Save to repository
      const savedExecution = await this.vveRepo.save(execution);

      this.logger.info('Vessel visit execution created successfully', { id: savedExecution.getId().getValue() });

      // Convert back to DTO
      return VesselVisitExecutionMapper.toDTO(savedExecution);
    } catch (error) {
      this.logger.error('Error creating vessel visit execution', error as Error, { dto });
      throw error;
    }
  }

  /**
   * Get vessel visit execution by ID
   */
  async getExecution(id: string): Promise<VesselVisitExecutionDTO> {
    this.logger.info('Fetching vessel visit execution', { id });

    try {
      const executionId = new VesselVisitExecutionId(id);
      const execution = await this.vveRepo.findById(executionId);

      if (!execution) {
        throw new NotFoundError('Vessel Visit Execution', id);
      }

      return VesselVisitExecutionMapper.toDTO(execution);
    } catch (error) {
      this.logger.error('Error fetching vessel visit execution', error as Error, { id });
      throw error;
    }
  }

  /**
   * List vessel visit executions with filters and pagination
   */
  async listExecutions(
    filters: VesselVisitExecutionFilters,
    pagination: VesselVisitExecutionPagination
  ): Promise<PaginatedVesselVisitExecutionsDTO> {
    this.logger.info('Listing vessel visit executions', { filters, pagination });

    try {
      // Convert DTO filters to domain filters
      const domainFilters: ExecutionFilters = {
        vesselId: filters.vesselId,
        operationPlanId: filters.operationPlanId ? new OperationPlanId(filters.operationPlanId) : undefined,
        status: filters.status as any,
        arrivalAfter: filters.arrivalAfter ? new Date(filters.arrivalAfter) : undefined,
        arrivalBefore: filters.arrivalBefore ? new Date(filters.arrivalBefore) : undefined
      };

      // Fetch from repository
      const executions = await this.vveRepo.findAll(domainFilters, pagination);

      // Count total for pagination
      const total = await this.vveRepo.count(domainFilters);

      // Convert to DTOs (simplified loop for robustness)
      const dataList: VesselVisitExecutionDTO[] = [];

      for (const execution of executions) {
        try {
          const dto = VesselVisitExecutionMapper.toDTO(execution);

          // Calculate metrics for US 4.1.10 (optional - don't fail if this fails)
          try {
            dto.metrics = await this.calculateMetrics(execution);
          } catch (metricsError) {
            this.logger.warn('Failed to calculate metrics for execution', { id: dto.id, error: metricsError });
            dto.metrics = undefined;
          }

          dataList.push(dto);
        } catch (mappingError) {
          this.logger.error('Failed to map execution to DTO', mappingError as Error);
        }
      }

      return {
        data: dataList,
        pagination: {
          page: pagination.page,
          limit: pagination.limit,
          total,
          totalPages: Math.ceil(total / pagination.limit)
        }
      };
    } catch (error) {
      this.logger.error('Error listing vessel visit executions', error as Error, { filters, pagination });
      // Return empty result instead of throwing error to prevent 500 response
      return {
        data: [],
        pagination: {
          page: pagination.page,
          limit: pagination.limit,
          total: 0,
          totalPages: 0
        }
      };
    }
  }

  /**
   * Update a vessel visit execution
   */
  async updateExecution(id: string, dto: UpdateVesselVisitExecutionDTO): Promise<VesselVisitExecutionDTO> {
    this.logger.info('Updating vessel visit execution', { id, dto });

    try {
      const executionId = new VesselVisitExecutionId(id);

      // Fetch existing execution
      const existingExecution = await this.vveRepo.findById(executionId);

      if (!existingExecution) {
        throw new NotFoundError('Vessel Visit Execution', id);
      }

      // Update fields if provided
      if (dto.actualArrival) {
        existingExecution.recordArrival(new Date(dto.actualArrival));
      }

      if (dto.actualDeparture) {
        existingExecution.recordDeparture(new Date(dto.actualDeparture));
      }

      if (dto.executedOperations) {
        // Add new executed operations
        for (const op of dto.executedOperations) {
          existingExecution.addExecutedOperation({
            operationId: op.operationId,
            cargoType: op.cargoType,
            quantity: op.quantity,
            actualDuration: op.actualDuration,
            resourcesUsed: [...op.resourcesUsed],
            actualStart: new Date(op.actualStart),
            actualEnd: new Date(op.actualEnd)
          });
        }
      }

      if (dto.status) {
        existingExecution.updateStatus(dto.status as any);
      }

      // Save updated execution
      const updatedExecution = await this.vveRepo.update(existingExecution);

      this.logger.info('Vessel visit execution updated successfully', { id });

      return VesselVisitExecutionMapper.toDTO(updatedExecution);
    } catch (error) {
      this.logger.error('Error updating vessel visit execution', error as Error, { id, dto });
      throw error;
    }
  }

  /**
   * Record arrival time for a vessel visit execution
   */
  async recordArrival(id: string, dto: RecordArrivalDTO): Promise<VesselVisitExecutionDTO> {
    this.logger.info('Recording arrival', { id, arrivalTime: dto.arrivalTime });

    try {
      const executionId = new VesselVisitExecutionId(id);

      // Fetch existing execution
      const execution = await this.vveRepo.findById(executionId);

      if (!execution) {
        throw new NotFoundError('Vessel Visit Execution', id);
      }

      // Record arrival
      execution.recordArrival(new Date(dto.arrivalTime));

      // Save updated execution
      const updatedExecution = await this.vveRepo.update(execution);

      this.logger.info('Arrival recorded successfully', { id });

      return VesselVisitExecutionMapper.toDTO(updatedExecution);
    } catch (error) {
      this.logger.error('Error recording arrival', error as Error, { id, dto });
      throw error;
    }
  }

  /**
   * Record departure time for a vessel visit execution
   */
  async recordDeparture(id: string, dto: RecordDepartureDTO): Promise<VesselVisitExecutionDTO> {
    this.logger.info('Recording departure', { id, departureTime: dto.departureTime });

    try {
      const executionId = new VesselVisitExecutionId(id);

      // Fetch existing execution
      const execution = await this.vveRepo.findById(executionId);

      if (!execution) {
        throw new NotFoundError('Vessel Visit Execution', id);
      }

      // Record departure
      execution.recordDeparture(new Date(dto.departureTime));

      // Save updated execution
      const updatedExecution = await this.vveRepo.update(execution);

      this.logger.info('Departure recorded successfully', { id });

      return VesselVisitExecutionMapper.toDTO(updatedExecution);
    } catch (error) {
      this.logger.error('Error recording departure', error as Error, { id, dto });
      throw error;
    }
  }

  /**
   * Compare vessel visit execution with operation plan
   */
  async compareWithPlan(executionId: string): Promise<ComparisonResultDTO> {
    this.logger.info('Comparing execution with plan', { executionId });

    try {
      const vveId = new VesselVisitExecutionId(executionId);

      // Fetch execution
      const execution = await this.vveRepo.findById(vveId);

      if (!execution) {
        throw new NotFoundError('Vessel Visit Execution', executionId);
      }

      // Check if execution has an associated operation plan
      const operationPlanId = execution.getOperationPlanId();

      if (!operationPlanId) {
        throw new BusinessRuleError('Vessel visit execution does not have an associated operation plan');
      }

      // Fetch operation plan
      const plan = await this.operationPlanRepo.findById(operationPlanId);

      if (!plan) {
        throw new NotFoundError('Operation Plan', operationPlanId.getValue());
      }

      // Perform comparison
      const comparisonResult = execution.compareWithPlan(plan);

      this.logger.info('Comparison completed successfully', { executionId });

      // Convert to DTO
      return VesselVisitExecutionMapper.comparisonResultToDTO(comparisonResult);
    } catch (error) {
      this.logger.error('Error comparing execution with plan', error as Error, { executionId });
      throw error;
    }
  }

  /**
   * Calculate performance metrics for a vessel visit execution
   * US 4.1.10 requirement
   */
  private async calculateMetrics(
    execution: VesselVisitExecution
  ): Promise<any> {
    const actualArrival = execution.getActualArrival();
    const actualDeparture = execution.getActualDeparture();
    const executedOps = execution.getExecutedOperations();

    // Calculate turnaround time (total time in port)
    const turnaroundTime = actualDeparture
      ? Math.floor((actualDeparture.getTime() - actualArrival.getTime()) / 1000)
      : null;

    // Berth occupancy time is the same as turnaround time
    const berthOccupancyTime = turnaroundTime;

    // Calculate total operation time
    const totalOperationTime = executedOps.reduce(
      (sum, op) => sum + op.actualDuration,
      0
    );

    // Initialize delay metrics
    let arrivalDelay: number | null = null;
    let departureDelay: number | null = null;
    let operationDelays: number | null = null;

    // If there's an operation plan, calculate delays
    const operationPlanId = execution.getOperationPlanId();
    if (operationPlanId) {
      try {
        const plan = await this.operationPlanRepo.findById(operationPlanId);

        if (plan) {
          const plannedOps = plan.getPlannedOperations();

          // Calculate arrival delay (using first planned operation's scheduled start)
          if (plannedOps.length > 0) {
            const firstPlannedOp = plannedOps[0];
            arrivalDelay = Math.floor(
              (actualArrival.getTime() - firstPlannedOp.scheduledStart.getTime()) / 1000
            );
          }

          // Calculate departure delay (using last planned operation's scheduled end)
          if (actualDeparture && plannedOps.length > 0) {
            const lastPlannedOp = plannedOps[plannedOps.length - 1];
            departureDelay = Math.floor(
              (actualDeparture.getTime() - lastPlannedOp.scheduledEnd.getTime()) / 1000
            );
          }

          // Calculate operation delays (sum of duration differences)
          operationDelays = executedOps.reduce((sum, executed) => {
            const planned = plannedOps.find(p => p.operationId === executed.operationId);
            if (planned) {
              return sum + (executed.actualDuration - planned.estimatedDuration);
            }
            return sum;
          }, 0);
        }
      } catch (error) {
        this.logger.warn('Could not load operation plan for metrics calculation', {
          operationPlanId: operationPlanId.getValue(),
          error
        });
      }
    }

    return {
      turnaroundTime,
      berthOccupancyTime,
      arrivalDelay,
      departureDelay,
      operationDelays,
      totalOperationTime
    };
  }

  /**
   * Generate a new vessel visit execution ID
   * Format: VVE0000001
   */
  private async generateVesselVisitExecutionId(): Promise<VesselVisitExecutionId> {
    // Get the count of existing executions to generate next ID
    const count = await this.vveRepo.count({});
    const nextNumber = count + 1;
    const id = `VVE${nextNumber.toString().padStart(7, '0')}`;
    return new VesselVisitExecutionId(id);
  }
}
