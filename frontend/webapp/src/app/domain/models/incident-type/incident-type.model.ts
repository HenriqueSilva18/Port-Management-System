/**
 * Incident Type Model
 * Matches the backend DTO for US 4.1.12: Incident Types Catalog Management
 */

/**
 * Severity levels for incident types
 */
export type IncidentTypeSeverity = 'MINOR' | 'MAJOR' | 'CRITICAL';

/**
 * Incident Type interface
 */
export interface IncidentType {
    code: string;           // T-INC001 format (unique identifier)
    name: string;           // Descriptive name
    description: string;    // Detailed text
    severity: IncidentTypeSeverity;
    parentId: string | null;  // Reference to parent incident type (null for root)
    parentName?: string;    // Resolved parent name (for display)
    createdAt: string;      // ISO 8601 date string
}

/**
 * DTO for creating a new incident type
 */
export interface CreateIncidentTypeRequest {
    name: string;
    description?: string;
    severity: IncidentTypeSeverity;
    parentId?: string;  // Optional parent code
}

/**
 * DTO for updating an incident type
 */
export interface UpdateIncidentTypeRequest {
    name?: string;
    description?: string;
    severity?: IncidentTypeSeverity;
    parentId?: string | null;  // Can set or clear parent
}

/**
 * Filters for listing incident types
 */
export interface IncidentTypeFilters {
    severity?: IncidentTypeSeverity;
    parentId?: string | null;  // null = root types only
    name?: string;  // partial match
}

/**
 * Severity options for dropdown
 */
export const SEVERITY_OPTIONS: { value: IncidentTypeSeverity; label: string }[] = [
    { value: 'MINOR', label: 'Minor' },
    { value: 'MAJOR', label: 'Major' },
    { value: 'CRITICAL', label: 'Critical' }
];
