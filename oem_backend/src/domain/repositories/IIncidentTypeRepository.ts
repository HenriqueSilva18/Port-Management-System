import { IncidentType } from '../entities/IncidentType';
import { IncidentTypeSeverity } from '../value-objects/IncidentTypeSeverity';

/**
 * Filters for querying incident types
 */
export interface IncidentTypeFilters {
    severity?: IncidentTypeSeverity;
    parentId?: string | null;  // null = root types only, undefined = all
    name?: string;  // partial match
}

/**
 * Pagination options
 */
export interface IncidentTypePagination {
    page: number;
    limit: number;
}

/**
 * Paginated result
 */
export interface PaginatedIncidentTypes {
    data: IncidentType[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}

/**
 * Repository interface for Incident Type persistence
 * Defines the contract for data access operations
 */
export interface IIncidentTypeRepository {
    /**
     * Save a new incident type
     */
    save(incidentType: IncidentType): Promise<IncidentType>;

    /**
     * Find incident type by its unique code
     */
    findByCode(code: string): Promise<IncidentType | null>;

    /**
     * Find all incident types with optional filters
     */
    findAll(filters?: IncidentTypeFilters): Promise<IncidentType[]>;

    /**
     * Find all incident types with pagination
     */
    findAllPaginated(
        filters?: IncidentTypeFilters,
        pagination?: IncidentTypePagination
    ): Promise<PaginatedIncidentTypes>;

    /**
     * Update an existing incident type
     */
    update(incidentType: IncidentType): Promise<IncidentType>;

    /**
     * Delete an incident type by code
     */
    delete(code: string): Promise<void>;

    /**
     * Check if an incident type with the given code exists
     */
    existsByCode(code: string): Promise<boolean>;

    /**
     * Check if an incident type with the given name exists (for uniqueness)
     */
    existsByName(name: string, excludeCode?: string): Promise<boolean>;

    /**
     * Count total incident types matching optional filters
     */
    count(filters?: IncidentTypeFilters): Promise<number>;

    /**
     * Find incident types by parent ID
     * Returns all direct children of the given parent
     */
    findByParentId(parentId: string): Promise<IncidentType[]>;

    /**
     * Check if an incident type has any children
     */
    hasChildren(code: string): Promise<boolean>;

    /**
     * Find the maximum incident type code in the database
     * Used for generating new unique codes
     */
    findMaxCode(): Promise<string | null>;
}
