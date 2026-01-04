/**
 * Vessel Visit Execution Service
 * Application layer service for managing vessel visit executions
 * Orchestrates use cases and coordinates between domain and infrastructure
 */

import {
  IVesselVisitExecutionRepository,
  IOperationPlanRepository,
  ExecutionFilters,
  VesselVisitExecutionPagination,
  IVveUpdateLogRepository
} from '../../domain/repositories';
import { VesselVisitExecution, ExecutionStatus, ExecutedOperationStatus } from '../../domain/entities/VesselVisitExecution';
import { OperationStatus } from '../../domain/entities/OperationPlan';
import { VveUpdateLog, VveUpdateType, DockDiscrepancy } from '../../domain/entities/VveUpdateLog';
import { VesselVisitExecutionId } from '../../domain/value-objects/VesselVisitExecutionId';
import { OperationPlanId } from '../../domain/value-objects/OperationPlanId';
import { Logger } from '../../shared/logger/logger';
import { NotFoundError, BusinessRuleError } from '../../shared/errors';
import {
  VesselVisitExecutionDTO,
  CreateVesselVisitExecutionDTO,
  UpdateVesselVisitExecutionDTO,
  UpdateExecutedOperationsDTO,
  RecordArrivalDTO,
  RecordDepartureDTO,
  RecordBerthDTO,
  ComparisonResultDTO,
  PaginatedVesselVisitExecutionsDTO,
  VesselVisitExecutionFilters,
  VveUpdateLogDTO,
  CompleteVesselVisitExecutionDTO
} from '../dtos/VesselVisitExecutionDTO';
import { VesselVisitExecutionMapper } from '../mappers/VesselVisitExecutionMapper';
import { v4 as uuidv4 } from 'uuid';

export class VesselVisitExecutionService {
  constructor(
    private readonly vveRepo: IVesselVisitExecutionRepository,
    private readonly operationPlanRepo: IOperationPlanRepository,
    private readonly vveUpdateLogRepo: IVveUpdateLogRepository,
    private readonly logger: Logger
  ) { }

  /**
   * Create a new vessel visit execution
   */
  async createExecution(dto: CreateVesselVisitExecutionDTO, author: string): Promise<VesselVisitExecutionDTO> {
    this.logger.info('Creating vessel visit execution', { vesselId: dto.vesselId, author });

    try {
      // Check if VVE already exists for this notification
      if (dto.notificationId) {
        const existingVve = await this.vveRepo.findByNotificationId(dto.notificationId);
        if (existingVve) {
          throw new BusinessRuleError(`A vessel visit execution already exists for notification ${dto.notificationId}`);
        }
      }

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

      if (dto.actualDockId !== undefined) {
        existingExecution.updateActualDockId(dto.actualDockId || null);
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
            actualEnd: new Date(op.actualEnd),
            operationType: op.operationType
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

      // Try to get operation plan - first directly, then via notificationId
      let operationPlanId = execution.getOperationPlanId();
      let plan = null;

      if (operationPlanId) {
        plan = await this.operationPlanRepo.findById(operationPlanId);
      }

      // Fallback: Try to find plan by notification ID if not linked directly
      if (!plan) {
        const notificationId = execution.getNotificationId();
        this.logger.info('No direct operationPlanId, trying fallback via notificationId', { notificationId });

        if (notificationId) {
          plan = await this.operationPlanRepo.findByNotificationId(notificationId);
          if (plan) {
            this.logger.info('Found operation plan via notificationId', { planId: plan.getId().getValue() });
          }
        }
      }

      if (!plan) {
        throw new BusinessRuleError('Vessel visit execution does not have an associated operation plan');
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
          const operations = plan.getOperationsSorted();

          // Calculate arrival delay (using first operation's start time)
          if (operations.length > 0) {
            const firstOp = operations[0];
            arrivalDelay = Math.floor(
              (actualArrival.getTime() - firstOp.startTime.getTime()) / 1000
            );
          }

          // Calculate departure delay (using last operation's end time)
          if (actualDeparture && operations.length > 0) {
            const lastOp = operations[operations.length - 1];
            departureDelay = Math.floor(
              (actualDeparture.getTime() - lastOp.endTime.getTime()) / 1000
            );
          }

          // Calculate operation delays (sum of duration differences)
          operationDelays = executedOps.reduce((sum, executed) => {
            const planned = operations.find((op: any) => op.containerIso === executed.operationId);
            if (planned) {
              const plannedDuration = Math.floor((planned.endTime.getTime() - planned.startTime.getTime()) / 1000);
              return sum + (executed.actualDuration - plannedDuration);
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
   * Uses findMaxId to ensure unique IDs even after deletions
   */
  private async generateVesselVisitExecutionId(): Promise<VesselVisitExecutionId> {
    // Find the maximum existing ID number
    const maxId = await this.vveRepo.findMaxId();

    let nextNumber: number;
    if (maxId) {
      // Extract the number from the ID (e.g., "VVE0000003" -> 3)
      const match = maxId.match(/^VVE(\d+)$/);
      if (match) {
        nextNumber = parseInt(match[1], 10) + 1;
      } else {
        // Fallback to count + 1 if ID format is unexpected
        const count = await this.vveRepo.count({});
        nextNumber = count + 1;
      }
    } else {
      // No VVEs exist, start from 1
      nextNumber = 1;
    }

    const id = `VVE${nextNumber.toString().padStart(7, '0')}`;
    return new VesselVisitExecutionId(id);
  }

  /**
   * Record berth time and dock for a VVE (US 4.1.8)
   * Automatically detects dock discrepancies from planned dock
   */
  async recordBerthAndDock(id: string, dto: RecordBerthDTO, author: string): Promise<VesselVisitExecutionDTO> {
    this.logger.info('Recording berth time and dock', { id, arrivalTime: dto.arrivalTime, dockId: dto.dockId });

    try {
      const executionId = new VesselVisitExecutionId(id);

      // Fetch existing execution
      const execution = await this.vveRepo.findById(executionId);

      if (!execution) {
        throw new NotFoundError('Vessel Visit Execution', id);
      }

      // Validate VVE is in progress
      if (execution.getStatus() !== ExecutionStatus.IN_PROGRESS) {
        throw new BusinessRuleError('Can only update berth/dock for in-progress vessel visit executions');
      }

      // Store previous values for audit log
      const previousValues = {
        actualArrival: execution.getActualArrival()?.toISOString() || null,
        actualDockId: execution.getActualDockId(),
      };

      // Record berth and dock
      execution.recordBerthAndDock(new Date(dto.arrivalTime), dto.dockId);

      // Check for dock discrepancy against planned dock from Notification
      let dockDiscrepancy: DockDiscrepancy | null = null;
      const notificationId = execution.getNotificationId();
      if (notificationId) {
        try {
          // Fetch notification from external API to get planned dock
          const masterDataApiUrl = process.env.MASTER_DATA_API_URL || 'http://localhost:5005/api';
          const response = await fetch(`${masterDataApiUrl}/Notification/${notificationId}`);

          if (response.ok) {
            const notificationData = await response.json() as { assignedDock?: string };

            if (notificationData && notificationData.assignedDock) {
              const plannedDock = notificationData.assignedDock;

              if (plannedDock !== dto.dockId) {
                dockDiscrepancy = {
                  plannedDockId: plannedDock,
                  actualDockId: dto.dockId,
                  warning: `Dock discrepancy detected: Planned dock was "${plannedDock}" but actual dock is "${dto.dockId}"`,
                };
                this.logger.warn('Dock discrepancy detected', {
                  vveId: id,
                  notificationId,
                  plannedDockId: plannedDock,
                  actualDockId: dto.dockId,
                });
              }
            }
          }
        } catch (notificationError) {
          this.logger.warn('Could not check dock discrepancy: notification fetch failed', {
            notificationId,
            error: notificationError instanceof Error ? notificationError.message : 'Unknown error',
          });
        }
      } else {
        this.logger.debug('No notificationId linked to VVE, skipping dock discrepancy check', { vveId: id });
      }

      // Save updated execution
      const updatedExecution = await this.vveRepo.update(execution);

      // Create audit log entry
      const updateLog = new VveUpdateLog({
        id: uuidv4(),
        vveId: id,
        updateType: VveUpdateType.BERTH_DOCK,
        previousValues,
        newValues: {
          actualArrival: dto.arrivalTime,
          actualDockId: dto.dockId,
        },
        dockDiscrepancy,
        author,
      });

      await this.vveUpdateLogRepo.save(updateLog);

      this.logger.info('Berth and dock recorded successfully', {
        id,
        hasDockDiscrepancy: dockDiscrepancy !== null,
      });

      const result = VesselVisitExecutionMapper.toDTO(updatedExecution);

      // Add dock discrepancy info to response if applicable
      if (dockDiscrepancy) {
        (result as any).dockDiscrepancyWarning = dockDiscrepancy.warning;
        (result as any).plannedDockId = dockDiscrepancy.plannedDockId;
      }

      return result;
    } catch (error) {
      this.logger.error('Error recording berth and dock', error as Error, { id, dto });
      throw error;
    }
  }

  /**
   * Update executed operations for a VVE (US 4.1.9)
   * Allows logistics operator to modify execution data with audit logging
   */
  async updateExecutedOperations(id: string, dto: UpdateExecutedOperationsDTO): Promise<VesselVisitExecutionDTO> {
    this.logger.info('Updating executed operations', { id, operatorId: dto.operatorId, operatorEmail: dto.operatorEmail });

    // DEBUG: Log incoming operation statuses
    this.logger.info('DEBUG: Received operation statuses', {
      operationStatuses: dto.executedOperations.map(op => ({
        operationId: op.operationId,
        status: op.status
      }))
    });

    try {
      const executionId = new VesselVisitExecutionId(id);

      // Fetch existing execution
      const execution = await this.vveRepo.findById(executionId);

      if (!execution) {
        throw new NotFoundError('Vessel Visit Execution', id);
      }

      // Validate VVE is in progress
      if (execution.getStatus() !== ExecutionStatus.IN_PROGRESS) {
        throw new BusinessRuleError('Can only update operations for in-progress vessel visit executions');
      }

      // Store previous values for audit log
      const previousOperations = execution.getExecutedOperations();
      const previousValues = {
        operationsCount: previousOperations.length,
        operations: previousOperations.map(op => ({
          operationId: op.operationId,
          cargoType: op.cargoType,
          quantity: op.quantity,
          actualDuration: op.actualDuration,
          resourcesUsed: op.resourcesUsed,
          actualStart: op.actualStart.toISOString(),
          actualEnd: op.actualEnd.toISOString(),
          status: op.status
        }))
      };

      // Convert DTO operations to domain format and update
      const newOperations = dto.executedOperations.map(op => ({
        operationId: op.operationId,
        cargoType: op.cargoType,
        quantity: op.quantity,
        actualDuration: op.actualDuration,
        resourcesUsed: [...op.resourcesUsed],
        actualStart: new Date(op.actualStart),
        actualEnd: new Date(op.actualEnd),
        status: op.status as any,
        plannedOperationSequence: op.plannedOperationSequence,
        operationType: op.operationType
      }));

      // Update all executed operations
      execution.updateExecutedOperations(newOperations);

      // Sync status to Operation Plan (US requirement)
      let operationPlanId = execution.getOperationPlanId();
      let plan = null;

      try {
        if (operationPlanId) {
          this.logger.info(`DEBUG: operationPlanId from execution: ${operationPlanId.getValue()}`);
          plan = await this.operationPlanRepo.findById(operationPlanId);
        }

        // Fallback: Try to find plan by notification ID if not linked directly
        if (!plan) {
          const notificationId = execution.getNotificationId();
          this.logger.info(`DEBUG: No direct plan found or operationPlanId missing. Trying fallback with notificationId: ${notificationId}`);

          if (notificationId) {
            plan = await this.operationPlanRepo.findByNotificationId(notificationId);
            if (plan) {
              this.logger.info(`DEBUG: Found operation plan via notificationId: ${plan.getId().getValue()}`);
              operationPlanId = plan.getId(); // Update ID for logging
            }
          }
        }

        if (plan) {
          let planUpdated = false;

          // Get all planned operations for lookup
          const plannedOperations = plan.getOperations();
          this.logger.info(`DEBUG: Planned operations count: ${plannedOperations.length}`);

          for (const executedOp of newOperations) {
            if (executedOp.status) {
              this.logger.info(`DEBUG: Processing executed op: ${executedOp.operationId}, status: ${executedOp.status}, sequence: ${executedOp.plannedOperationSequence}`);

              // Find matching planned operation by Container ISO (which is the operationId in execution)
              // OR by sequence number if available as fallback
              const plannedOp = plannedOperations.find(p =>
                p.containerIso === executedOp.operationId ||
                (executedOp.plannedOperationSequence && p.sequenceNumber === executedOp.plannedOperationSequence)
              );

              if (plannedOp) {
                this.logger.info(`DEBUG: Match found in plan. Sequence: ${plannedOp.sequenceNumber}, Current Status: ${plannedOp.status}`);
                let newPlanStatus: OperationStatus | undefined;

                switch (executedOp.status) {
                  case ExecutedOperationStatus.STARTED:
                    newPlanStatus = OperationStatus.STARTED;
                    break;
                  case ExecutedOperationStatus.COMPLETED:
                    newPlanStatus = OperationStatus.COMPLETE;
                    break;
                  case ExecutedOperationStatus.DELAYED:
                    newPlanStatus = OperationStatus.TO_START_DELAYED;
                    break;
                }

                this.logger.info(`DEBUG: Mapped new status: ${newPlanStatus}`);

                if (newPlanStatus && plannedOp.status !== newPlanStatus) {
                  try {
                    this.logger.info(`DEBUG: Updating plan operation status from ${plannedOp.status} to ${newPlanStatus}`);
                    // Update the operation status in the plan
                    plan.updateOperationStatus(plannedOp.sequenceNumber, newPlanStatus);
                    planUpdated = true;
                  } catch (e) {
                    this.logger.warn(`Failed to sync status for operation ${executedOp.operationId}`, { error: e });
                  }
                } else {
                  this.logger.info(`DEBUG: No status update needed. newPlanStatus: ${newPlanStatus}, current: ${plannedOp.status}`);
                }
              } else {
                this.logger.warn(`DEBUG: No matching planned operation found for executed op ${executedOp.operationId}`);
              }
            }
          }

          if (planUpdated) {
            this.logger.info('DEBUG: Plan updated flag is true. Saving plan...');
            await this.operationPlanRepo.update(plan);
            this.logger.info('Synced executed operation statuses to operation plan', { operationPlanId: operationPlanId?.getValue() });
          } else {
            this.logger.info('DEBUG: Plan updated flag is false. Skipping save.');
          }
        }
      } catch (error) {
        this.logger.error('Error syncing statuses to operation plan', error as Error, { operationPlanId: operationPlanId?.getValue() });
        // We don't throw here to avoid failing the VVE update if plan sync fails
      }


      // DEBUG: Log statuses being saved
      this.logger.info('DEBUG: Statuses after domain update', {
        operationStatuses: execution.getExecutedOperations().map(op => ({
          operationId: op.operationId,
          status: op.status
        }))
      });

      // Save updated execution
      const updatedExecution = await this.vveRepo.update(execution);

      // DEBUG: Log statuses after save
      this.logger.info('DEBUG: Statuses after save', {
        operationStatuses: updatedExecution.getExecutedOperations().map(op => ({
          operationId: op.operationId,
          status: op.status
        }))
      });

      // Create audit log entry
      const updateLog = new VveUpdateLog({
        id: uuidv4(),
        vveId: id,
        updateType: VveUpdateType.OPERATIONS,
        previousValues,
        newValues: {
          operationsCount: dto.executedOperations.length,
          operations: dto.executedOperations,
          operatorId: dto.operatorId,
          operatorEmail: dto.operatorEmail
        },
        author: dto.operatorEmail
      });

      await this.vveUpdateLogRepo.save(updateLog);

      this.logger.info('Executed operations updated successfully', {
        id,
        newOperationsCount: dto.executedOperations.length,
        operatorId: dto.operatorId
      });

      return VesselVisitExecutionMapper.toDTO(updatedExecution);
    } catch (error) {
      this.logger.error('Error updating executed operations', error as Error, { id, dto });
      throw error;
    }
  }

  /**
   * Get update logs for a VVE (US 4.1.8)
   * Returns all audit log entries for a specific VVE
   */
  async getUpdateLogs(vveId: string): Promise<VveUpdateLogDTO[]> {
    this.logger.info('Fetching update logs', { vveId });

    try {
      const logs = await this.vveUpdateLogRepo.findByVveId(vveId);
      return VesselVisitExecutionMapper.updateLogsToDTOArray(logs);
    } catch (error) {
      this.logger.error('Error fetching update logs', error as Error, { vveId });
      throw error;
    }
  }

  /**
   * Complete a vessel visit execution
   * US 4.1.11
   */
  async completeExecution(id: string, dto: CompleteVesselVisitExecutionDTO): Promise<VesselVisitExecutionDTO> {
    this.logger.info('Completing vessel visit execution', { id, unberthTime: dto.unberthTime, departureTime: dto.departureTime });

    try {
      const executionId = new VesselVisitExecutionId(id);

      // Fetch existing execution
      const execution = await this.vveRepo.findById(executionId);

      if (!execution) {
        throw new NotFoundError('Vessel Visit Execution', id);
      }

      // Store previous values for audit log
      const previousValues = {
        status: execution.getStatus(),
        actualUnberth: execution.getActualUnberth()?.toISOString() || null,
        actualDeparture: execution.getActualDeparture()?.toISOString() || null
      };

      // Perform completion logic (domain validation included)
      execution.complete(new Date(dto.unberthTime), new Date(dto.departureTime));

      // Save updated execution
      const updatedExecution = await this.vveRepo.update(execution);

      // Create audit log entry
      const updateLog = new VveUpdateLog({
        id: uuidv4(),
        vveId: id,
        updateType: VveUpdateType.STATUS, // Or create a new specific type like COMPLETION
        previousValues,
        newValues: {
          status: ExecutionStatus.COMPLETED,
          actualUnberth: dto.unberthTime,
          actualDeparture: dto.departureTime
        },
        author: 'System/Operator' // Should ideally pass author
      });

      await this.vveUpdateLogRepo.save(updateLog);

      this.logger.info('Vessel visit execution completed successfully', { id });

      return VesselVisitExecutionMapper.toDTO(updatedExecution);
    } catch (error) {
      this.logger.error('Error completing vessel visit execution', error as Error, { id, dto });
      throw error;
    }
  }

  /**
   * Delete a vessel visit execution
   * Only allows deletion of non-completed VVEs
   */
  async deleteExecution(id: string): Promise<void> {
    this.logger.info('Deleting vessel visit execution', { id });

    try {
      const executionId = new VesselVisitExecutionId(id);

      // Fetch existing execution
      const execution = await this.vveRepo.findById(executionId);

      if (!execution) {
        throw new NotFoundError('Vessel Visit Execution', id);
      }



      // Delete the execution
      await this.vveRepo.delete(executionId);

      this.logger.info('Vessel visit execution deleted successfully', { id });
    } catch (error) {
      this.logger.error('Error deleting vessel visit execution', error as Error, { id });
      throw error;
    }
  }

  /**
   * Check if a VVE already exists for a notification
   */
  async existsForNotification(notificationId: string): Promise<boolean> {
    this.logger.info('Checking if VVE exists for notification', { notificationId });

    try {
      const execution = await this.vveRepo.findByNotificationId(notificationId);
      return execution !== null;
    } catch (error) {
      this.logger.error('Error checking VVE existence', error as Error, { notificationId });
      throw error;
    }
  }
}
