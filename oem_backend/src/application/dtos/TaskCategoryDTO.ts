/**
 * Data Transfer Objects for Task Category
 * Used for API communication and data transfer between layers
 */

/**
 * Task type enum DTO
 */
export enum TaskTypeDTO {
  INSPECTION = 'INSPECTION',
  MAINTENANCE = 'MAINTENANCE',
  CLEANING = 'CLEANING',
  SECURITY = 'SECURITY',
  OTHER = 'OTHER'
}

/**
 * DTO for creating a new task category
 */
export interface CreateTaskCategoryDTO {
  id: string; // TCAT0001 format
  name: string;
  description: string;
  type: TaskTypeDTO;
}

/**
 * DTO for updating a task category
 */
export interface UpdateTaskCategoryDTO {
  name?: string;
  description?: string;
  type?: TaskTypeDTO;
}

/**
 * Complete task category DTO (response)
 */
export interface TaskCategoryDTO {
  id: string;
  name: string;
  description: string;
  type: TaskTypeDTO;
  createdAt: string; // ISO 8601 date string
}

/**
 * Filters for listing task categories
 */
export interface TaskCategoryFilters {
  type?: TaskTypeDTO;
  name?: string; // partial match
}

/**
 * Paginated response
 */
export interface PaginatedTaskCategoriesDTO {
  data: TaskCategoryDTO[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
