/**
 * Data Transfer Objects for Task Category
 * Used for API communication and data transfer between layers
 */

/**
 * DTO for creating a new task category
 */
export interface CreateTaskCategoryDTO {
  name: string;
  description?: string;
  defaultDurationMinutes?: number | null;
}

/**
 * DTO for updating a task category
 */
export interface UpdateTaskCategoryDTO {
  name?: string;
  description?: string;
  defaultDurationMinutes?: number | null;
}

/**
 * Complete task category DTO (response)
 */
export interface TaskCategoryDTO {
  code: string;
  name: string;
  description: string;
  defaultDurationMinutes: number | null;
  createdAt: string; // ISO 8601 date string
}

/**
 * Filters for listing task categories
 */
export interface TaskCategoryFilters {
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
