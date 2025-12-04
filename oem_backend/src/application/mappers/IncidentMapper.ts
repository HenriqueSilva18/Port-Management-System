/**
 * Mapper for Incident
 * Converts between domain entities and DTOs
 */

import {
  Incident,
  IncidentStatus,
  IncidentNote
} from '../../domain/entities/Incident';
import { IncidentId } from '../../domain/value-objects/IncidentId';
import { VesselVisitExecutionId } from '../../domain/value-objects/VesselVisitExecutionId';
import { Severity } from '../../domain/value-objects/Severity';
import {
  IncidentDTO,
  CreateIncidentDTO,
  IncidentStatusDTO,
  SeverityDTO,
  IncidentNoteDTO
} from '../dtos/IncidentDTO';

export class IncidentMapper {
  /**
   * Convert domain entity to DTO
   */
  static toDTO(entity: Incident): IncidentDTO {
    return {
      id: entity.getId().getValue(),
      vesselVisitExecutionId: entity.getVesselVisitExecutionId().getValue(),
      incidentTypeId: entity.getIncidentTypeId(),
      occurredAt: entity.getOccurredAt().toISOString(),
      severity: this.severityToDTO(entity.getSeverity()),
      description: entity.getDescription(),
      status: this.incidentStatusToDTO(entity.getStatus()),
      notes: entity.getNotes().map(note => this.incidentNoteToDTO(note)),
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
      vesselVisitExecutionId: new VesselVisitExecutionId(dto.vesselVisitExecutionId),
      incidentTypeId: dto.incidentTypeId,
      occurredAt: new Date(dto.occurredAt),
      severity: this.severityToDomain(dto.severity),
      description: dto.description,
      status: dto.status ? this.incidentStatusToDomain(dto.status) : IncidentStatus.OPEN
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
