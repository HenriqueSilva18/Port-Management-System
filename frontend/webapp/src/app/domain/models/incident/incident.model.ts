/**
 * Incident Model - Domain model for incidents
 * User Story 4.1.13
 */

/**
 * Severity levels for incidents (aligned with IncidentType severity)
 */
export type IncidentSeverity = 'MINOR' | 'MAJOR' | 'CRITICAL';

export const SEVERITY_OPTIONS: { value: IncidentSeverity; label: string }[] = [
    { value: 'MINOR', label: 'Minor' },
    { value: 'MAJOR', label: 'Major' },
    { value: 'CRITICAL', label: 'Critical' }
];

/**
 * Incident status
 */
export type IncidentStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';

export const STATUS_OPTIONS: { value: IncidentStatus; label: string }[] = [
    { value: 'OPEN', label: 'Open' },
    { value: 'IN_PROGRESS', label: 'In Progress' },
    { value: 'RESOLVED', label: 'Resolved' },
    { value: 'CLOSED', label: 'Closed' }
];

/**
 * VVE Association Type
 * Defines how VVEs are associated to an incident
 */
export type VveAssociationType = 'ALL_ACTIVE' | 'SPECIFIC' | 'UPCOMING';

export const VVE_ASSOCIATION_OPTIONS: { value: VveAssociationType; label: string }[] = [
    { value: 'ALL_ACTIVE', label: 'All Active VVEs' },
    { value: 'SPECIFIC', label: 'Specific VVEs' },
    { value: 'UPCOMING', label: 'Upcoming VVEs' }
];

/**
 * Incident Note
 */
export interface IncidentNote {
    text: string;
    addedAt: string;
    addedBy: string;
}

/**
 * Incident model
 */
export interface Incident {
    id: string;
    incidentTypeId: string;
    incidentTypeName?: string; // Populated for display
    startTime: string;
    endTime: string | null;
    durationMinutes: number | null;
    severity: IncidentSeverity;
    description: string;
    status: IncidentStatus;
    affectedVveIds: string[];
    vveAssociationType: VveAssociationType;
    createdBy: string;
    notes: IncidentNote[];
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
}

/**
 * Request to create a new incident
 */
export interface CreateIncidentRequest {
    incidentTypeId: string;
    startTime: string;
    severity: IncidentSeverity;
    description: string;
    affectedVveIds?: string[];
    vveAssociationType?: VveAssociationType;
    createdBy: string;
}

/**
 * Request to update an incident
 */
export interface UpdateIncidentRequest {
    incidentTypeId?: string;
    startTime?: string;
    severity?: IncidentSeverity;
    description?: string;
    status?: IncidentStatus;
    vveAssociationType?: VveAssociationType;
    affectedVveIds?: string[];
}

/**
 * Request to resolve an incident
 */
export interface ResolveIncidentRequest {
    endTime: string;
}

/**
 * Request to associate a VVE with an incident
 */
export interface AssociateVveRequest {
    vveId: string;
}

/**
 * Filters for listing incidents
 */
export interface IncidentFilters {
    vveId?: string;
    vesselImo?: string;
    incidentTypeId?: string;
    description?: string;
    severity?: IncidentSeverity;
    status?: IncidentStatus;
    isActive?: boolean;
    startTimeAfter?: string;
    startTimeBefore?: string;
}

/**
 * Paginated incidents response
 */
export interface PaginatedIncidents {
    data: Incident[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}
