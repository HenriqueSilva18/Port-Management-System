/**
 * Mapper for Operation Plan
 * Converts between domain entities and DTOs
 */

import { OperationPlan, Operation, OperationType, OperationStatus } from '../../domain/entities/OperationPlan';
import { OperationPlanId } from '../../domain/value-objects/OperationPlanId';
import {
  OperationPlanDTO,
  CreateOperationPlanDTO,
  OperationDTO
} from '../dtos/OperationPlanDTO';

export class OperationPlanMapper {
  /**
   * Convert domain entity to DTO
   */
  static toDTO(entity: OperationPlan): OperationPlanDTO {
    const metadata = entity.getMetadata();

    return {
      id: entity.getId().getValue(),
      notificationId: entity.getNotificationId(),
      operations: entity.getOperationsSorted().map(op => this.operationToDTO(op)),
      metadata: {
        creationDate: metadata.creationDate.toISOString(),
        author: metadata.author,
        authorId: metadata.authorId,
        authorEmail: metadata.authorEmail,
        algorithmUsed: metadata.algorithmUsed
      },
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
      notificationId: dto.notificationId,
      operations: dto.operations.map(op => this.operationToDomain(op)),
      metadata: {
        creationDate: new Date(),
        author: dto.metadata.author,
        authorId: dto.metadata.authorId,
        authorEmail: dto.metadata.authorEmail || 'iarti@system',
        algorithmUsed: dto.metadata.algorithmUsed
      }
    });
  }

  /**
   * Convert Operation to DTO
   */
  private static operationToDTO(operation: Operation): OperationDTO {
    return {
      type: operation.type,
      containerIso: operation.containerIso,
      sequenceNumber: operation.sequenceNumber,
      startTime: operation.startTime.toISOString(),
      endTime: operation.endTime.toISOString(),
      status: operation.status,
      assignedCrane: operation.assignedCrane,
      assignedStaff: operation.assignedStaff
    };
  }

  /**
   * Convert OperationDTO to domain object
   */
  private static operationToDomain(dto: OperationDTO): Operation {
    return {
      type: dto.type as OperationType,
      containerIso: dto.containerIso,
      sequenceNumber: dto.sequenceNumber,
      startTime: new Date(dto.startTime),
      endTime: new Date(dto.endTime),
      status: dto.status as OperationStatus,
      assignedCrane: dto.assignedCrane,
      assignedStaff: dto.assignedStaff
    };
  }

  /**
   * Convert array of entities to DTOs
   */
  static toDTOArray(entities: OperationPlan[]): OperationPlanDTO[] {
    return entities.map(entity => this.toDTO(entity));
  }
}
