/**
 * Mapper for Task Category
 * Converts between domain entities and DTOs
 */

import {
  TaskCategory,
  TaskType
} from '../../domain/entities/TaskCategory';
import {
  TaskCategoryDTO,
  CreateTaskCategoryDTO,
  TaskTypeDTO
} from '../dtos/TaskCategoryDTO';

export class TaskCategoryMapper {
  /**
   * Convert domain entity to DTO
   */
  static toDTO(entity: TaskCategory): TaskCategoryDTO {
    return {
      id: entity.getId(),
      name: entity.getName(),
      description: entity.getDescription(),
      type: this.taskTypeToDTO(entity.getType()),
      createdAt: entity.getCreatedAt().toISOString()
    };
  }

  /**
   * Convert DTO to domain entity
   */
  static toDomain(dto: CreateTaskCategoryDTO): TaskCategory {
    return new TaskCategory({
      id: dto.id,
      name: dto.name,
      description: dto.description,
      type: this.taskTypeToDomain(dto.type)
    });
  }

  /**
   * Convert TaskType to DTO
   */
  private static taskTypeToDTO(type: TaskType): TaskTypeDTO {
    return type as unknown as TaskTypeDTO;
  }

  /**
   * Convert TaskTypeDTO to domain enum
   */
  private static taskTypeToDomain(type: TaskTypeDTO): TaskType {
    return type as unknown as TaskType;
  }

  /**
   * Convert array of entities to DTOs
   */
  static toDTOArray(entities: TaskCategory[]): TaskCategoryDTO[] {
    return entities.map(entity => this.toDTO(entity));
  }
}
