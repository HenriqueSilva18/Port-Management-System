/**
 * Data Transfer Objects for Incident Type
 * Used for API communication and data transfer between layers
 */

/**
 * Incident category enum DTO
 */
export enum IncidentCategoryDTO {
  OPERATIONAL = 'OPERATIONAL',
  SAFETY = 'SAFETY',
  EQUIPMENT = 'EQUIPMENT',
  WEATHER = 'WEATHER',
  OTHER = 'OTHER'
}

/**
 * DTO for creating a new incident type
 */
export interface CreateIncidentTypeDTO {
  id: string; // INCTYPE0001 format
  name: string;
  description: string;
  category: IncidentCategoryDTO;
}

/**
 * DTO for updating an incident type
 */
export interface UpdateIncidentTypeDTO {
  name?: string;
  description?: string;
  category?: IncidentCategoryDTO;
}

/**
 * Complete incident type DTO (response)
 */
export interface IncidentTypeDTO {
  id: string;
  name: string;
  description: string;
  category: IncidentCategoryDTO;
  createdAt: string; // ISO 8601 date string
}

/**
 * Filters for listing incident types
 */
export interface IncidentTypeFilters {
  category?: IncidentCategoryDTO;
  name?: string; // partial match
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
