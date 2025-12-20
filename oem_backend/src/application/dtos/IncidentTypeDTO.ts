/**
 * Data Transfer Objects for Incident Type
 * Used for API communication and data transfer between layers
 * 
 * As per US 4.1.12:
 * - Code: Unique alpha-numeric identifier (T-INC001 format)
 * - Name: Descriptive name
 * - Description: Detailed text
 * - Severity: Minor, Major, Critical
 * - ParentId: Reference to parent Incident Type (nullable for root types)
 */

/**
 * Incident type severity enum DTO
 */
export enum IncidentTypeSeverityDTO {
  MINOR = 'MINOR',
  MAJOR = 'MAJOR',
  CRITICAL = 'CRITICAL'
}

/**
 * DTO for creating a new incident type
 * Code is auto-generated, not provided by client
 */
export interface CreateIncidentTypeDTO {
  name: string;
  description?: string;
  severity: IncidentTypeSeverityDTO;
  parentId?: string;  // Optional parent code (T-INC001 format)
}

/**
 * DTO for updating an incident type
 */
export interface UpdateIncidentTypeDTO {
  name?: string;
  description?: string;
  severity?: IncidentTypeSeverityDTO;
  parentId?: string | null;  // Can set or clear parent
}

/**
 * Complete incident type DTO (response)
 */
export interface IncidentTypeDTO {
  code: string;  // T-INC001 format
  name: string;
  description: string;
  severity: IncidentTypeSeverityDTO;
  parentId: string | null;
  createdAt: string;  // ISO 8601 date string
}

/**
 * Filters for listing incident types
 */
export interface IncidentTypeFiltersDTO {
  severity?: IncidentTypeSeverityDTO;
  parentId?: string | null;  // null = root types only, omit = all
  name?: string;  // partial match
}

/**
 * Paginated response
 */
export interface PaginatedIncidentTypesDTO {
  data: IncidentTypeDTO[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
