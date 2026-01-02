import { Incident, IncidentStatus } from '../entities/Incident';
import { IncidentId } from '../value-objects/IncidentId';
import { Severity } from '../value-objects/Severity';
import { DateTimeRange } from '../value-objects/DateTimeRange';

/**
 * Filters for querying incidents
 */
export interface IncidentFilters {
  vveId?: string; // Filter by specific VVE ID
  vesselImo?: string; // Filter by vessel IMO (via VVE vesselId)
  incidentTypeId?: string;
  description?: string; // Filter by description (partial match)
  severity?: Severity;
  status?: IncidentStatus;
  isActive?: boolean;
  startTimeAfter?: Date;
  startTimeBefore?: Date;
}

/**
 * Pagination parameters
 */
export interface Pagination {
  page: number;
  limit: number;
}

/**
 * Statistics about incident frequency
 */
export interface IncidentStatistics {
  incidentTypeId: string;
  incidentTypeName: string;
  count: number;
  averageSeverity: string;
}

/**
 * Repository interface for Incidents
 * Defines contract for persistence operations
 * Implementation will be in infrastructure layer
 */
export interface IIncidentRepository {
  /**
   * Save a new incident
   */
  save(incident: Incident): Promise<Incident>;

  /**
   * Find incident by ID
   */
  findById(id: IncidentId): Promise<Incident | null>;

  /**
   * Find all incidents with optional filters and pagination
   */
  findAll(filters?: IncidentFilters, pagination?: Pagination): Promise<Incident[]>;

  /**
   * Find all active incidents (no end time set)
   */
  findActive(): Promise<Incident[]>;

  /**
   * Update an existing incident
   */
  update(incident: Incident): Promise<Incident>;

  /**
   * Count total incidents matching filters
   */
  count(filters?: IncidentFilters): Promise<number>;

  /**
   * Delete an incident by ID
   */
  delete(id: IncidentId): Promise<void>;

  /**
   * Get statistics about frequent incidents within a time range
   */
  findFrequentIncidents(timeRange: DateTimeRange): Promise<IncidentStatistics[]>;

  /**
   * Find the maximum incident ID in the database
   * Used for generating new unique IDs
   */
  findMaxId(): Promise<string | null>;
}
