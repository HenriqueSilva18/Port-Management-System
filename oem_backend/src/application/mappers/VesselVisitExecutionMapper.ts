/**
 * Mapper for Vessel Visit Execution
 * Converts between domain entities and DTOs
 */

import {
  VesselVisitExecution,
  ExecutedOperation,
  ExecutionStatus,
  ComparisonResult
} from '../../domain/entities/VesselVisitExecution';
import { VesselVisitExecutionId } from '../../domain/value-objects/VesselVisitExecutionId';
import { OperationPlanId } from '../../domain/value-objects/OperationPlanId';
import {
  VesselVisitExecutionDTO,
  CreateVesselVisitExecutionDTO,
  ExecutedOperationDTO,
  ExecutedOperationStatusDTO,
  ExecutionStatusDTO,
  ComparisonResultDTO,
  VveUpdateLogDTO,
  DockDiscrepancyDTO
} from '../dtos/VesselVisitExecutionDTO';
import { VveUpdateLog } from '../../domain/entities/VveUpdateLog';

export class VesselVisitExecutionMapper {
  /**
   * Convert domain entity to DTO
   */
  static toDTO(entity: VesselVisitExecution): VesselVisitExecutionDTO {
    return {
      id: entity.getId().getValue(),
      vesselId: entity.getVesselId(),
      notificationId: entity.getNotificationId(),
      operationPlanId: entity.getOperationPlanId()?.getValue() || null,
      actualArrival: entity.getActualArrival().toISOString(),
      actualUnberth: entity.getActualUnberth()?.toISOString() || null,
      actualDeparture: entity.getActualDeparture()?.toISOString() || null,
      actualDockId: entity.getActualDockId(),
      executedOperations: entity.getExecutedOperations().map(op => this.executedOperationToDTO(op)),
      status: this.executionStatusToDTO(entity.getStatus()),
      author: entity.getAuthor(),
      createdAt: entity.getCreatedAt().toISOString(),
      updatedAt: entity.getUpdatedAt().toISOString(),
      // Delay fields
      arrivalDelay: entity.getArrivalDelay(),
      departureDelay: entity.getDepartureDelay(),
      totalDelay: entity.getTotalDelay(),
      expectedArrival: entity.getExpectedArrival()?.toISOString() || null,
      expectedDeparture: entity.getExpectedDeparture()?.toISOString() || null
    };
  }

  /**
   * Convert DTO to domain entity
   */
  static toDomain(dto: CreateVesselVisitExecutionDTO, id: VesselVisitExecutionId, author: string): VesselVisitExecution {
    return new VesselVisitExecution({
      id,
      vesselId: dto.vesselId,
      notificationId: dto.notificationId,
      operationPlanId: dto.operationPlanId ? new OperationPlanId(dto.operationPlanId) : null,
      actualArrival: new Date(dto.actualArrival),
      actualUnberth: dto.actualUnberth ? new Date(dto.actualUnberth) : null,
      actualDeparture: dto.actualDeparture ? new Date(dto.actualDeparture) : null,
      actualDockId: dto.actualDockId || null,
      executedOperations: dto.executedOperations?.map(op => this.executedOperationToDomain(op)) || [],
      status: dto.status ? this.executionStatusToDomain(dto.status) : ExecutionStatus.IN_PROGRESS,
      author: author,
      // Delay fields
      arrivalDelay: dto.arrivalDelay,
      departureDelay: dto.departureDelay,
      totalDelay: dto.totalDelay,
      expectedArrival: dto.expectedArrival ? new Date(dto.expectedArrival) : null,
      expectedDeparture: dto.expectedDeparture ? new Date(dto.expectedDeparture) : null
    });
  }

  /**
   * Convert ExecutedOperation to DTO
   */
  private static executedOperationToDTO(operation: ExecutedOperation): ExecutedOperationDTO {
    return {
      operationId: operation.operationId,
      cargoType: operation.cargoType,
      quantity: operation.quantity,
      actualDuration: operation.actualDuration,
      resourcesUsed: [...operation.resourcesUsed],
      actualStart: operation.actualStart.toISOString(),
      actualEnd: operation.actualEnd.toISOString(),
      status: operation.status as unknown as ExecutedOperationStatusDTO,
      plannedOperationSequence: operation.plannedOperationSequence,
      operationType: operation.operationType
    };
  }

  /**
   * Convert ExecutedOperationDTO to domain object
   */
  private static executedOperationToDomain(dto: ExecutedOperationDTO): ExecutedOperation {
    return {
      operationId: dto.operationId,
      cargoType: dto.cargoType,
      quantity: dto.quantity,
      actualDuration: dto.actualDuration,
      resourcesUsed: [...dto.resourcesUsed],
      actualStart: new Date(dto.actualStart),
      actualEnd: new Date(dto.actualEnd),
      status: dto.status as any,
      plannedOperationSequence: dto.plannedOperationSequence,
      operationType: dto.operationType
    };
  }

  /**
   * Convert ExecutionStatus to DTO
   */
  private static executionStatusToDTO(status: ExecutionStatus): ExecutionStatusDTO {
    return status as unknown as ExecutionStatusDTO;
  }

  /**
   * Convert ExecutionStatusDTO to domain enum
   */
  private static executionStatusToDomain(status: ExecutionStatusDTO): ExecutionStatus {
    return status as unknown as ExecutionStatus;
  }

  /**
   * Convert ComparisonResult to DTO
   */
  static comparisonResultToDTO(result: ComparisonResult): ComparisonResultDTO {
    return {
      arrivalDeviation: result.arrivalDeviation,
      departureDeviation: result.departureDeviation,
      operationDeviations: result.operationDeviations.map(dev => ({
        operationId: dev.operationId,
        durationDeviation: dev.durationDeviation,
        quantityDeviation: dev.quantityDeviation,
        startDeviation: dev.startDeviation
      })),
      totalDurationDeviation: result.totalDurationDeviation
    };
  }

  /**
   * Convert array of entities to DTOs
   */
  static toDTOArray(entities: VesselVisitExecution[]): VesselVisitExecutionDTO[] {
    return entities.map(entity => this.toDTO(entity));
  }

  /**
   * Convert VveUpdateLog entity to DTO
   */
  static updateLogToDTO(log: VveUpdateLog): VveUpdateLogDTO {
    const discrepancy = log.getDockDiscrepancy();
    const dockDiscrepancy: DockDiscrepancyDTO | undefined = discrepancy
      ? {
        plannedDockId: discrepancy.plannedDockId,
        actualDockId: discrepancy.actualDockId,
        warning: discrepancy.warning,
      }
      : undefined;

    return {
      id: log.getId(),
      vveId: log.getVveId(),
      updateType: log.getUpdateType(),
      previousValues: log.getPreviousValues(),
      newValues: log.getNewValues(),
      dockDiscrepancy,
      author: log.getAuthor(),
      timestamp: log.getTimestamp().toISOString(),
    };
  }

  /**
   * Convert array of VveUpdateLog entities to DTOs
   */
  static updateLogsToDTOArray(logs: VveUpdateLog[]): VveUpdateLogDTO[] {
    return logs.map(log => this.updateLogToDTO(log));
  }
}
