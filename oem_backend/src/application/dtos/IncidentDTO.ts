/**
 * Data Transfer Objects for Incident
 * Used for API communication and data transfer between layers
 */

/**
 * Severity enum DTO
 */
export enum SeverityDTO {
  MINOR = 'MINOR',
  MAJOR = 'MAJOR',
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
 * VVE Association Type enum DTO
 */
export enum VveAssociationTypeDTO {
  ALL_ACTIVE = 'ALL_ACTIVE',
  SPECIFIC = 'SPECIFIC',
  UPCOMING = 'UPCOMING'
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
  incidentTypeId: string;
  startTime: string; // ISO 8601 date string
  severity: SeverityDTO;
  description: string;
  affectedVveIds?: string[];
  vveAssociationType?: VveAssociationTypeDTO;
  createdBy: string;
}

/**
 * DTO for updating an incident
 */
export interface UpdateIncidentDTO {
  incidentTypeId?: string;
  startTime?: string; // ISO 8601 date string
  severity?: SeverityDTO;
  description?: string;
  status?: IncidentStatusDTO;
  vveAssociationType?: VveAssociationTypeDTO;
  affectedVveIds?: string[];
}

/**
 * DTO for resolving an incident
 */
export interface ResolveIncidentDTO {
  endTime: string; // ISO 8601 date string
}

/**
 * DTO for associating a VVE with an incident
 */
export interface AssociateVveDTO {
  vveId: string;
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
  incidentTypeId: string;
  startTime: string; // ISO 8601 date string
  endTime: string | null; // ISO 8601 date string or null if active
  durationMinutes: number | null;
  severity: SeverityDTO;
  description: string;
  status: IncidentStatusDTO;
  affectedVveIds: string[];
  vveAssociationType: VveAssociationTypeDTO;
  createdBy: string;
  notes: IncidentNoteDTO[];
  isActive: boolean;
  createdAt: string; // ISO 8601 date string
  updatedAt: string; // ISO 8601 date string
}

/**
 * Filters for listing incidents
 */
export interface IncidentFilters {
  vesselId?: string; // Filter by vessel via VVE
  vesselImo?: string; // Filter by vessel IMO (searches VVEs by vesselId)
  vveId?: string; // Filter by specific VVE ID
  incidentTypeId?: string;
  description?: string; // Filter by description (partial match)
  severity?: SeverityDTO;
  status?: IncidentStatusDTO;
  isActive?: boolean;
  startTimeAfter?: string; // ISO 8601 date string
  startTimeBefore?: string; // ISO 8601 date string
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
