/**
 * Mapper for Incident
 * Converts between domain entities and DTOs
 */

import {
  Incident,
  IncidentStatus,
  IncidentNote,
  VveAssociationType
} from '../../domain/entities/Incident';
import { IncidentId } from '../../domain/value-objects/IncidentId';
import { Severity } from '../../domain/value-objects/Severity';
import {
  IncidentDTO,
  CreateIncidentDTO,
  IncidentStatusDTO,
  SeverityDTO,
  IncidentNoteDTO,
  VveAssociationTypeDTO
} from '../dtos/IncidentDTO';

export class IncidentMapper {
  /**
   * Convert domain entity to DTO
   */
  static toDTO(entity: Incident): IncidentDTO {
    return {
      id: entity.getId().getValue(),
      incidentTypeId: entity.getIncidentTypeId(),
      startTime: entity.getStartTime().toISOString(),
      endTime: entity.getEndTime()?.toISOString() || null,
      durationMinutes: entity.getDurationMinutes(),
      severity: this.severityToDTO(entity.getSeverity()),
      description: entity.getDescription(),
      status: this.incidentStatusToDTO(entity.getStatus()),
      affectedVveIds: entity.getAffectedVveIds(),
      vveAssociationType: this.vveAssociationTypeToDTO(entity.getVveAssociationType()),
      createdBy: entity.getCreatedBy(),
      notes: entity.getNotes().map(note => this.incidentNoteToDTO(note)),
      isActive: entity.isActive(),
      createdAt: entity.getCreatedAt().toISOString(),
      updatedAt: entity.getUpdatedAt().toISOString()
    };
  }

  /**
   * Convert DTO to domain entity
   */
  static toDomain(dto: CreateIncidentDTO, id: IncidentId): Incident {
    return new Incident({
      id,
      incidentTypeId: dto.incidentTypeId,
      startTime: new Date(dto.startTime),
      severity: this.severityToDomain(dto.severity),
      description: dto.description,
      affectedVveIds: dto.affectedVveIds || [],
      vveAssociationType: dto.vveAssociationType
        ? this.vveAssociationTypeToDomain(dto.vveAssociationType)
        : VveAssociationType.SPECIFIC,
      createdBy: dto.createdBy,
      status: IncidentStatus.OPEN
    });
  }

  /**
   * Convert Severity to DTO
   */
  private static severityToDTO(severity: Severity): SeverityDTO {
    return severity as unknown as SeverityDTO;
  }

  /**
   * Convert SeverityDTO to domain enum
   */
  private static severityToDomain(severity: SeverityDTO): Severity {
    return severity as unknown as Severity;
  }

  /**
   * Convert IncidentStatus to DTO
   */
  private static incidentStatusToDTO(status: IncidentStatus): IncidentStatusDTO {
    return status as unknown as IncidentStatusDTO;
  }

  /**
   * Convert IncidentStatusDTO to domain enum
   */
  private static incidentStatusToDomain(status: IncidentStatusDTO): IncidentStatus {
    return status as unknown as IncidentStatus;
  }

  /**
   * Convert VveAssociationType to DTO
   */
  private static vveAssociationTypeToDTO(type: VveAssociationType): VveAssociationTypeDTO {
    return type as unknown as VveAssociationTypeDTO;
  }

  /**
   * Convert VveAssociationTypeDTO to domain enum
   */
  private static vveAssociationTypeToDomain(type: VveAssociationTypeDTO): VveAssociationType {
    return type as unknown as VveAssociationType;
  }

  /**
   * Convert IncidentNote to DTO
   */
  private static incidentNoteToDTO(note: IncidentNote): IncidentNoteDTO {
    return {
      text: note.text,
      addedAt: note.addedAt.toISOString(),
      addedBy: note.addedBy
    };
  }

  /**
   * Convert array of entities to DTOs
   */
  static toDTOArray(entities: Incident[]): IncidentDTO[] {
    return entities.map(entity => this.toDTO(entity));
  }
}
