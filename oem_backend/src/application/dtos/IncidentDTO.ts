/**
 * Data Transfer Objects for Incident
 * Used for API communication and data transfer between layers
 */

/**
 * Severity enum DTO
 */
export enum SeverityDTO {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL'
}

/**
 * Incident status enum DTO
 */
export enum IncidentStatusDTO {
  OPEN = 'OPEN',
  IN_PROGRESS = 'IN_PROGRESS',
  RESOLVED = 'RESOLVED',
  CLOSED = 'CLOSED'
}

/**
 * Incident note DTO
 */
export interface IncidentNoteDTO {
  text: string;
  addedAt: string; // ISO 8601 date string
  addedBy: string;
}

/**
 * DTO for creating a new incident
 */
export interface CreateIncidentDTO {
  vesselVisitExecutionId: string;
  incidentTypeId: string;
  occurredAt: string; // ISO 8601 date string
  severity: SeverityDTO;
  description: string;
  status?: IncidentStatusDTO;
}

/**
 * DTO for updating an incident
 */
export interface UpdateIncidentDTO {
  severity?: SeverityDTO;
  description?: string;
  status?: IncidentStatusDTO;
}

/**
 * DTO for adding a note to an incident
 */
export interface AddIncidentNoteDTO {
  text: string;
  addedBy: string;
}

/**
 * Complete incident DTO (response)
 */
export interface IncidentDTO {
  id: string;
  vesselVisitExecutionId: string;
  incidentTypeId: string;
  occurredAt: string; // ISO 8601 date string
  severity: SeverityDTO;
  description: string;
  status: IncidentStatusDTO;
  notes: IncidentNoteDTO[];
  createdAt: string; // ISO 8601 date string
  updatedAt: string; // ISO 8601 date string
}

/**
 * Filters for listing incidents
 */
export interface IncidentFilters {
  vesselVisitExecutionId?: string;
  incidentTypeId?: string;
  severity?: SeverityDTO;
  status?: IncidentStatusDTO;
  occurredAfter?: string; // ISO 8601 date string
  occurredBefore?: string; // ISO 8601 date string
}

/**
 * Paginated response
 */
export interface PaginatedIncidentsDTO {
  data: IncidentDTO[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

/**
 * Incident statistics DTO
 */
export interface IncidentStatisticsDTO {
  incidentTypeId: string;
  incidentTypeName: string;
  count: number;
  averageSeverity: number; // 1-4 scale
  mostCommonSeverity: SeverityDTO;
}

/**
 * Frequent incidents response DTO
 */
export interface FrequentIncidentsDTO {
  timeRange: {
    start: string; // ISO 8601 date string
    end: string; // ISO 8601 date string
  };
  statistics: IncidentStatisticsDTO[];
}
