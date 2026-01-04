/**
 * Incident Service
 * Application layer service for managing incidents
 * Orchestrates use cases and coordinates between domain and infrastructure
 */

import {
  IIncidentRepository,
  IVesselVisitExecutionRepository,
  IncidentFilters as DomainIncidentFilters,
  IncidentPagination,
  IncidentStatistics
} from '../../domain/repositories';
import { Incident, VveAssociationType } from '../../domain/entities/Incident';
import { IncidentId } from '../../domain/value-objects/IncidentId';
import { DateTimeRange } from '../../domain/value-objects/DateTimeRange';
import { Logger } from '../../shared/logger/logger';
import { NotFoundError } from '../../shared/errors';
import {
  IncidentDTO,
  CreateIncidentDTO,
  UpdateIncidentDTO,
  AddIncidentNoteDTO,
  PaginatedIncidentsDTO,
  IncidentFilters,
  FrequentIncidentsDTO,
  IncidentStatisticsDTO,
  SeverityDTO,
  ResolveIncidentDTO,
  AssociateVveDTO
} from '../dtos/IncidentDTO';
import { IncidentMapper } from '../mappers/IncidentMapper';

export class IncidentService {
  constructor(
    private readonly incidentRepo: IIncidentRepository,
    private readonly vveRepo: IVesselVisitExecutionRepository,
    private readonly logger: Logger
  ) { }

  /**
   * Create a new incident
   */
  async createIncident(dto: CreateIncidentDTO): Promise<IncidentDTO> {
    this.logger.info('Creating incident', { incidentTypeId: dto.incidentTypeId, createdBy: dto.createdBy });

    try {
      // Generate new ID
      const id = await this.generateIncidentId();

      // Convert DTO to domain entity
      const incident = IncidentMapper.toDomain(dto, id);

      // Save to repository
      const savedIncident = await this.incidentRepo.save(incident);

      this.logger.info('Incident created successfully', { id: savedIncident.getId().getValue() });

      // Convert back to DTO
      return IncidentMapper.toDTO(savedIncident);
    } catch (error) {
      this.logger.error('Error creating incident', error as Error, { dto });
      throw error;
    }
  }

  /**
   * Get incident by ID
   */
  async getIncident(id: string): Promise<IncidentDTO> {
    this.logger.info('Fetching incident', { id });

    try {
      const incidentId = new IncidentId(id);
      const incident = await this.incidentRepo.findById(incidentId);

      if (!incident) {
        throw new NotFoundError('Incident', id);
      }

      return IncidentMapper.toDTO(incident);
    } catch (error) {
      this.logger.error('Error fetching incident', error as Error, { id });
      throw error;
    }
  }

  /**
   * List incidents with filters and pagination
   */
  async listIncidents(
    filters: IncidentFilters,
    pagination: IncidentPagination
  ): Promise<PaginatedIncidentsDTO> {
    this.logger.info('Listing incidents', { filters, pagination });

    try {
      // Convert DTO filters to domain filters
      const domainFilters: DomainIncidentFilters = {
        vveId: filters.vveId,
        vesselImo: filters.vesselImo,
        incidentTypeId: filters.incidentTypeId,
        description: filters.description,
        severity: filters.severity as any,
        status: filters.status as any,
        isActive: filters.isActive,
        startTimeAfter: filters.startTimeAfter ? new Date(filters.startTimeAfter) : undefined,
        startTimeBefore: filters.startTimeBefore ? new Date(filters.startTimeBefore) : undefined
      };

      // Fetch from repository
      const incidents = await this.incidentRepo.findAll(domainFilters, pagination);

      // Count total for pagination
      const total = await this.incidentRepo.count(domainFilters);

      // Convert to DTOs
      const data = IncidentMapper.toDTOArray(incidents);

      return {
        data,
        pagination: {
          page: pagination.page,
          limit: pagination.limit,
          total,
          totalPages: Math.ceil(total / pagination.limit)
        }
      };
    } catch (error) {
      this.logger.error('Error listing incidents', error as Error, { filters, pagination });
      throw error;
    }
  }

  /**
   * Get all active incidents (no end time set)
   */
  async getActiveIncidents(): Promise<IncidentDTO[]> {
    this.logger.info('Fetching active incidents');

    try {
      const incidents = await this.incidentRepo.findActive();
      return IncidentMapper.toDTOArray(incidents);
    } catch (error) {
      this.logger.error('Error fetching active incidents', error as Error);
      throw error;
    }
  }

  /**
   * Update an incident
   */
  async updateIncident(id: string, dto: UpdateIncidentDTO): Promise<IncidentDTO> {
    this.logger.info('Updating incident', { id, dto });

    try {
      const incidentId = new IncidentId(id);

      // Fetch existing incident
      const existingIncident = await this.incidentRepo.findById(incidentId);

      if (!existingIncident) {
        throw new NotFoundError('Incident', id);
      }

      // Update fields if provided
      if (dto.incidentTypeId) {
        existingIncident.updateIncidentTypeId(dto.incidentTypeId);
      }

      if (dto.startTime) {
        existingIncident.updateStartTime(new Date(dto.startTime));
      }

      if (dto.severity) {
        existingIncident.updateSeverity(dto.severity as any);
      }

      if (dto.description) {
        existingIncident.updateDescription(dto.description);
      }

      if (dto.status) {
        existingIncident.updateStatus(dto.status as any);
      }

      if (dto.vveAssociationType) {
        existingIncident.updateVveAssociationType(dto.vveAssociationType as any);
      }

      if (dto.affectedVveIds !== undefined) {
        existingIncident.updateAffectedVveIds(dto.affectedVveIds);
      }

      // Save updated incident
      const updatedIncident = await this.incidentRepo.update(existingIncident);

      this.logger.info('Incident updated successfully', { id });

      return IncidentMapper.toDTO(updatedIncident);
    } catch (error) {
      this.logger.error('Error updating incident', error as Error, { id, dto });
      throw error;
    }
  }

  /**
   * Resolve an incident (set end time and auto-compute duration)
   */
  async resolveIncident(id: string, dto: ResolveIncidentDTO): Promise<IncidentDTO> {
    this.logger.info('Resolving incident', { id, endTime: dto.endTime });

    try {
      const incidentId = new IncidentId(id);

      // Fetch existing incident
      const incident = await this.incidentRepo.findById(incidentId);

      if (!incident) {
        throw new NotFoundError('Incident', id);
      }

      // Resolve the incident (auto-computes duration)
      incident.resolve(new Date(dto.endTime));

      // Save updated incident
      const updatedIncident = await this.incidentRepo.update(incident);

      this.logger.info('Incident resolved successfully', {
        id,
        durationMinutes: updatedIncident.getDurationMinutes()
      });

      return IncidentMapper.toDTO(updatedIncident);
    } catch (error) {
      this.logger.error('Error resolving incident', error as Error, { id, dto });
      throw error;
    }
  }

  /**
   * Associate a VVE with an incident
   */
  async associateVve(id: string, dto: AssociateVveDTO): Promise<IncidentDTO> {
    this.logger.info('Associating VVE with incident', { incidentId: id, vveId: dto.vveId });

    try {
      const incidentId = new IncidentId(id);

      // Fetch existing incident
      const incident = await this.incidentRepo.findById(incidentId);

      if (!incident) {
        throw new NotFoundError('Incident', id);
      }

      // Associate VVE
      incident.associateVve(dto.vveId);

      // Save updated incident
      const updatedIncident = await this.incidentRepo.update(incident);

      this.logger.info('VVE associated with incident successfully', { incidentId: id, vveId: dto.vveId });

      return IncidentMapper.toDTO(updatedIncident);
    } catch (error) {
      this.logger.error('Error associating VVE with incident', error as Error, { id, dto });
      throw error;
    }
  }

  /**
   * Detach a VVE from an incident
   */
  async detachVve(id: string, vveId: string): Promise<IncidentDTO> {
    this.logger.info('Detaching VVE from incident', { incidentId: id, vveId });

    try {
      const incidentId = new IncidentId(id);

      // Fetch existing incident
      const incident = await this.incidentRepo.findById(incidentId);

      if (!incident) {
        throw new NotFoundError('Incident', id);
      }

      // Detach VVE
      incident.detachVve(vveId);

      // Save updated incident
      const updatedIncident = await this.incidentRepo.update(incident);

      this.logger.info('VVE detached from incident successfully', { incidentId: id, vveId });

      return IncidentMapper.toDTO(updatedIncident);
    } catch (error) {
      this.logger.error('Error detaching VVE from incident', error as Error, { id, vveId });
      throw error;
    }
  }

  /**
   * Add a note to an incident
   */
  async addNote(id: string, dto: AddIncidentNoteDTO): Promise<IncidentDTO> {
    this.logger.info('Adding note to incident', { id, addedBy: dto.addedBy });

    try {
      const incidentId = new IncidentId(id);

      // Fetch existing incident
      const incident = await this.incidentRepo.findById(incidentId);

      if (!incident) {
        throw new NotFoundError('Incident', id);
      }

      // Add note
      incident.addNote(dto.text, dto.addedBy);

      // Save updated incident
      const updatedIncident = await this.incidentRepo.update(incident);

      this.logger.info('Note added to incident successfully', { id });

      return IncidentMapper.toDTO(updatedIncident);
    } catch (error) {
      this.logger.error('Error adding note to incident', error as Error, { id, dto });
      throw error;
    }
  }

  /**
   * Get frequent incidents analytics
   */
  async getFrequentIncidents(startDate: string, endDate: string): Promise<FrequentIncidentsDTO> {
    this.logger.info('Fetching frequent incidents', { startDate, endDate });

    try {
      const timeRange = new DateTimeRange(new Date(startDate), new Date(endDate));

      // Fetch statistics from repository
      const statistics = await this.incidentRepo.findFrequentIncidents(timeRange);

      // Convert to DTO
      const statisticsDTO: IncidentStatisticsDTO[] = statistics.map(stat => ({
        incidentTypeId: stat.incidentTypeId,
        incidentTypeName: stat.incidentTypeName,
        count: stat.count,
        averageSeverity: this.mapSeverityStringToNumber(stat.averageSeverity),
        mostCommonSeverity: this.mapSeverityToDTO(stat.averageSeverity)
      }));

      return {
        timeRange: {
          start: timeRange.getStart().toISOString(),
          end: timeRange.getEnd().toISOString()
        },
        statistics: statisticsDTO
      };
    } catch (error) {
      this.logger.error('Error fetching frequent incidents', error as Error, { startDate, endDate });
      throw error;
    }
  }

  /**
   * Map severity string to DTO enum
   */
  private mapSeverityToDTO(severity: string): SeverityDTO {
    return severity as SeverityDTO;
  }

  /**
   * Map severity string to numeric value (1-4 scale)
   */
  private mapSeverityStringToNumber(severity: string): number {
    const severityMap: { [key: string]: number } = {
      'LOW': 1,
      'MEDIUM': 2,
      'HIGH': 3,
      'CRITICAL': 4
    };
    return severityMap[severity] || 2; // Default to MEDIUM if unknown
  }

  /**
   * Delete an incident
   */
  async deleteIncident(id: string): Promise<void> {
    this.logger.info('Deleting incident', { id });

    try {
      const incidentId = new IncidentId(id);

      // Verify incident exists
      const incident = await this.incidentRepo.findById(incidentId);
      if (!incident) {
        throw new NotFoundError('Incident', id);
      }

      // Delete the incident
      await this.incidentRepo.delete(incidentId);

      this.logger.info('Incident deleted successfully', { id });
    } catch (error) {
      this.logger.error('Error deleting incident', error as Error, { id });
      throw error;
    }
  }

  /**
   * Generate a new incident ID
   * Format: INC0000001
   * Uses findMaxId to ensure unique IDs even after deletions
   */
  private async generateIncidentId(): Promise<IncidentId> {
    // Find the maximum existing ID number
    const maxId = await this.incidentRepo.findMaxId();
    
    let nextNumber: number;
    if (maxId) {
      // Extract the number from the ID (e.g., "INC0000003" -> 3)
      const match = maxId.match(/^INC(\d+)$/);
      if (match) {
        nextNumber = parseInt(match[1], 10) + 1;
      } else {
        // Fallback to count + 1 if ID format is unexpected
        const count = await this.incidentRepo.count({});
        nextNumber = count + 1;
      }
    } else {
      // No incidents exist, start from 1
      nextNumber = 1;
    }
    
    const id = `INC${nextNumber.toString().padStart(7, '0')}`;
    return new IncidentId(id);
  }
}
