/**
 * Mapper for Incident Type
 * Converts between domain entities and DTOs
 */

import {
  IncidentType,
  IncidentCategory
} from '../../domain/entities/IncidentType';
import {
  IncidentTypeDTO,
  CreateIncidentTypeDTO,
  IncidentCategoryDTO
} from '../dtos/IncidentTypeDTO';

export class IncidentTypeMapper {
  /**
   * Convert domain entity to DTO
   */
  static toDTO(entity: IncidentType): IncidentTypeDTO {
    return {
      id: entity.getId(),
      name: entity.getName(),
      description: entity.getDescription(),
      category: this.incidentCategoryToDTO(entity.getCategory()),
      createdAt: entity.getCreatedAt().toISOString()
    };
  }

  /**
   * Convert DTO to domain entity
   */
  static toDomain(dto: CreateIncidentTypeDTO): IncidentType {
    return new IncidentType({
      id: dto.id,
      name: dto.name,
      description: dto.description,
      category: this.incidentCategoryToDomain(dto.category)
    });
  }

  /**
   * Convert IncidentCategory to DTO
   */
  private static incidentCategoryToDTO(category: IncidentCategory): IncidentCategoryDTO {
    return category as unknown as IncidentCategoryDTO;
  }

  /**
   * Convert IncidentCategoryDTO to domain enum
   */
  private static incidentCategoryToDomain(category: IncidentCategoryDTO): IncidentCategory {
    return category as unknown as IncidentCategory;
  }

  /**
   * Convert array of entities to DTOs
   */
  static toDTOArray(entities: IncidentType[]): IncidentTypeDTO[] {
    return entities.map(entity => this.toDTO(entity));
  }
}
