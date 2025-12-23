/**
 * Mapper for Task Category
 * Converts between domain entities and DTOs
 * Updated for US 4.1.14 - removed TaskType, added defaultDurationMinutes
 */

import { TaskCategory } from '../../domain/entities/TaskCategory';
import {
  TaskCategoryDTO,
  CreateTaskCategoryDTO
} from '../dtos/TaskCategoryDTO';

export class TaskCategoryMapper {
  /**
   * Convert domain entity to DTO
   */
  static toDTO(entity: TaskCategory): TaskCategoryDTO {
    return {
      code: entity.getId(),
      name: entity.getName(),
      description: entity.getDescription(),
      defaultDurationMinutes: entity.getDefaultDurationMinutes() ?? null,
      createdAt: entity.getCreatedAt().toISOString()
    };
  }

  /**
   * Convert DTO to domain entity
   */
  static toDomain(dto: CreateTaskCategoryDTO & { id: string }): TaskCategory {
    return new TaskCategory({
      id: dto.id,
      name: dto.name,
      description: dto.description || '',
      defaultDurationMinutes: dto.defaultDurationMinutes ?? undefined
    });
  }

  /**
   * Convert array of entities to DTOs
   */
  static toDTOArray(entities: TaskCategory[]): TaskCategoryDTO[] {
    return entities.map(entity => this.toDTO(entity));
  }
}

