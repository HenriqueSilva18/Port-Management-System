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
import { Incident } from '../../domain/entities/Incident';
import { IncidentId } from '../../domain/value-objects/IncidentId';
import { VesselVisitExecutionId } from '../../domain/value-objects/VesselVisitExecutionId';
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
  SeverityDTO
} from '../dtos/IncidentDTO';
import { IncidentMapper } from '../mappers/IncidentMapper';

export class IncidentService {
  constructor(
    private readonly incidentRepo: IIncidentRepository,
    private readonly vveRepo: IVesselVisitExecutionRepository,
    private readonly logger: Logger
  ) {}

  /**
   * Create a new incident
   */
  async createIncident(dto: CreateIncidentDTO): Promise<IncidentDTO> {
    this.logger.info('Creating incident', { vesselVisitExecutionId: dto.vesselVisitExecutionId });

    try {
      // Validate vessel visit execution exists
      const vveId = new VesselVisitExecutionId(dto.vesselVisitExecutionId);
      const vve = await this.vveRepo.findById(vveId);
      
      if (!vve) {
        throw new NotFoundError('Vessel Visit Execution', dto.vesselVisitExecutionId);
      }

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
        vesselVisitExecutionId: filters.vesselVisitExecutionId ? new VesselVisitExecutionId(filters.vesselVisitExecutionId) : undefined,
        incidentTypeId: filters.incidentTypeId,
        severity: filters.severity as any,
        status: filters.status as any,
        occurredAfter: filters.occurredAfter ? new Date(filters.occurredAfter) : undefined,
        occurredBefore: filters.occurredBefore ? new Date(filters.occurredBefore) : undefined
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
      if (dto.severity) {
        existingIncident.updateSeverity(dto.severity as any);
      }

      if (dto.status) {
        existingIncident.updateStatus(dto.status as any);
      }

      // Note: description cannot be updated directly in the domain entity
      // If needed, this would require adding an updateDescription method to the entity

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
   * Generate a new incident ID
   * Format: INC0000001
   */
  private async generateIncidentId(): Promise<IncidentId> {
    // Get the count of existing incidents to generate next ID
    const count = await this.incidentRepo.count({});
    const nextNumber = count + 1;
    const id = `INC${nextNumber.toString().padStart(7, '0')}`;
    return new IncidentId(id);
  }
}
