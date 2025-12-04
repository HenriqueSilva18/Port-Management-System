/**
 * Mapper for Complementary Task
 * Converts between domain entities and DTOs
 */

import {
  ComplementaryTask,
  TaskStatus
} from '../../domain/entities/ComplementaryTask';
import { VesselVisitExecutionId } from '../../domain/value-objects/VesselVisitExecutionId';
import {
  ComplementaryTaskDTO,
  CreateComplementaryTaskDTO,
  TaskStatusDTO
} from '../dtos/ComplementaryTaskDTO';

export class ComplementaryTaskMapper {
  /**
   * Convert domain entity to DTO
   */
  static toDTO(entity: ComplementaryTask): ComplementaryTaskDTO {
    return {
      id: entity.getId(),
      vesselVisitExecutionId: entity.getVesselVisitExecutionId().getValue(),
      categoryId: entity.getCategoryId(),
      description: entity.getDescription(),
      duration: entity.getDuration(),
      resourcesUsed: entity.getResourcesUsed(),
      status: this.taskStatusToDTO(entity.getStatus()),
      observations: entity.getObservations(),
      createdAt: entity.getCreatedAt().toISOString(),
      updatedAt: entity.getUpdatedAt().toISOString()
    };
  }

  /**
   * Convert DTO to domain entity
   */
  static toDomain(dto: CreateComplementaryTaskDTO): ComplementaryTask {
    return new ComplementaryTask({
      id: dto.id,
      vesselVisitExecutionId: new VesselVisitExecutionId(dto.vesselVisitExecutionId),
      categoryId: dto.categoryId,
      description: dto.description,
      duration: dto.duration,
      resourcesUsed: dto.resourcesUsed || [],
      status: dto.status ? this.taskStatusToDomain(dto.status) : TaskStatus.PENDING,
      observations: dto.observations || ''
    });
  }

  /**
   * Convert TaskStatus to DTO
   */
  private static taskStatusToDTO(status: TaskStatus): TaskStatusDTO {
    return status as unknown as TaskStatusDTO;
  }

  /**
   * Convert TaskStatusDTO to domain enum
   */
  private static taskStatusToDomain(status: TaskStatusDTO): TaskStatus {
    return status as unknown as TaskStatus;
  }

  /**
   * Convert array of entities to DTOs
   */
  static toDTOArray(entities: ComplementaryTask[]): ComplementaryTaskDTO[] {
    return entities.map(entity => this.toDTO(entity));
  }
}
