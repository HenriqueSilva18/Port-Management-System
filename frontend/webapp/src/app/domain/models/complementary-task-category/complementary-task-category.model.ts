/**
 * Complementary Task Category Model
 * User Story 4.1.14
 */

export interface ComplementaryTaskCategory {
    code: string;
    name: string;
    description: string;
    defaultDurationMinutes: number | null;
}

export interface CreateComplementaryTaskCategoryRequest {
    name: string;
    description?: string;
    defaultDurationMinutes?: number | null;
}

export interface UpdateComplementaryTaskCategoryRequest {
    name: string;
    description?: string;
    defaultDurationMinutes?: number | null;
}

export interface ComplementaryTaskCategoryFilters {
    code?: string;
    name?: string;
}
