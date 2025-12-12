/**
 * Mapper for Operation Plan
 * Converts between domain entities and DTOs
 */

import { OperationPlan, PlannedOperation } from '../../domain/entities/OperationPlan';
import { OperationPlanId } from '../../domain/value-objects/OperationPlanId';
import {
  OperationPlanDTO,
  CreateOperationPlanDTO,
  PlannedOperationDTO
} from '../dtos/OperationPlanDTO';

export class OperationPlanMapper {
  /**
   * Convert domain entity to DTO
   */
  static toDTO(entity: OperationPlan): OperationPlanDTO {
    const metadata = entity.getMetadata();

    return {
      id: entity.getId().getValue(),
      vesselVisitId: entity.getVesselVisitId(),
      targetDate: entity.getTargetDate().toISOString(),
      metadata: {
        creationDate: metadata.creationDate.toISOString(),
        author: metadata.author,
        authorId: metadata.authorId,
        algorithmUsed: metadata.algorithmUsed
      },
      vvnCount: entity.getVvnCount(),
      plannedOperations: entity.getPlannedOperations().map(op => this.plannedOperationToDTO(op)),
      createdAt: entity.getCreatedAt().toISOString(),
      updatedAt: entity.getUpdatedAt().toISOString()
    };
  }

  /**
   * Convert DTO to domain entity
   */
  static toDomain(dto: CreateOperationPlanDTO, id: OperationPlanId): OperationPlan {
    return new OperationPlan({
      id,
      vesselVisitId: dto.vesselVisitId,
      targetDate: new Date(dto.targetDate),
      metadata: {
        creationDate: new Date(dto.metadata.creationDate),
        author: dto.metadata.author,
        authorId: dto.metadata.authorId,
        algorithmUsed: dto.metadata.algorithmUsed
      },
      plannedOperations: dto.plannedOperations.map(op => this.plannedOperationToDomain(op))
    });
  }

  /**
   * Convert PlannedOperation to DTO
   */
  private static plannedOperationToDTO(operation: PlannedOperation): PlannedOperationDTO {
    return {
      operationId: operation.operationId,
      cargoType: operation.cargoType,
      quantity: operation.quantity,
      estimatedDuration: operation.estimatedDuration,
      assignedResources: [...operation.assignedResources],
      scheduledStart: operation.scheduledStart.toISOString(),
      scheduledEnd: operation.scheduledEnd.toISOString()
    };
  }

  /**
   * Convert PlannedOperationDTO to domain object
   */
  private static plannedOperationToDomain(dto: PlannedOperationDTO): PlannedOperation {
    return {
      operationId: dto.operationId,
      cargoType: dto.cargoType,
      quantity: dto.quantity,
      estimatedDuration: dto.estimatedDuration,
      assignedResources: [...dto.assignedResources],
      scheduledStart: new Date(dto.scheduledStart),
      scheduledEnd: new Date(dto.scheduledEnd)
    };
  }

  /**
   * Convert array of entities to DTOs
   */
  static toDTOArray(entities: OperationPlan[]): OperationPlanDTO[] {
    return entities.map(entity => this.toDTO(entity));
  }
}
