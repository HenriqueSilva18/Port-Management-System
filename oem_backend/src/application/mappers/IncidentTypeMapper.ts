/**
 * Mapper for Incident Type
 * Converts between domain entities and DTOs
 */

import { IncidentType } from '../../domain/entities/IncidentType';
import { IncidentTypeSeverity } from '../../domain/value-objects/IncidentTypeSeverity';
import {
  IncidentTypeDTO,
  CreateIncidentTypeDTO,
  UpdateIncidentTypeDTO,
  IncidentTypeSeverityDTO
} from '../dtos/IncidentTypeDTO';

export class IncidentTypeMapper {
  /**
   * Convert domain entity to DTO
   */
  static toDTO(entity: IncidentType): IncidentTypeDTO {
    return {
      code: entity.getCode(),
      name: entity.getName(),
      description: entity.getDescription(),
      severity: this.severityToDTO(entity.getSeverity()),
      parentId: entity.getParentId(),
      createdAt: entity.getCreatedAt().toISOString()
    };
  }

  /**
   * Convert CreateDTO to domain entity (with generated code)
   */
  static toDomain(dto: CreateIncidentTypeDTO, code: string): IncidentType {
    return new IncidentType({
      code,
      name: dto.name,
      description: dto.description || '',
      severity: this.severityToDomain(dto.severity),
      parentId: dto.parentId || null
    });
  }

  /**
   * Apply update DTO to existing entity data
   */
  static applyUpdate(
    entity: IncidentType,
    dto: UpdateIncidentTypeDTO
  ): IncidentType {
    return new IncidentType({
      code: entity.getCode(),
      name: dto.name !== undefined ? dto.name : entity.getName(),
      description: dto.description !== undefined ? dto.description : entity.getDescription(),
      severity: dto.severity !== undefined
        ? this.severityToDomain(dto.severity)
        : entity.getSeverity(),
      parentId: dto.parentId !== undefined ? dto.parentId : entity.getParentId(),
      createdAt: entity.getCreatedAt()
    });
  }

  /**
   * Convert IncidentTypeSeverity to DTO
   */
  private static severityToDTO(severity: IncidentTypeSeverity): IncidentTypeSeverityDTO {
    return severity as unknown as IncidentTypeSeverityDTO;
  }

  /**
   * Convert IncidentTypeSeverityDTO to domain enum
   */
  private static severityToDomain(severity: IncidentTypeSeverityDTO): IncidentTypeSeverity {
    return severity as unknown as IncidentTypeSeverity;
  }

  /**
   * Convert array of entities to DTOs
   */
  static toDTOArray(entities: IncidentType[]): IncidentTypeDTO[] {
    return entities.map(entity => this.toDTO(entity));
  }
}
