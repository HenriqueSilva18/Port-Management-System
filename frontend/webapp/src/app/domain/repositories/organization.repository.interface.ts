import { Observable } from 'rxjs';
import { Organization } from '../models/organization/organization.entity';

/**
 * IOrganizationRepository Interface
 * Defines the contract for organization data access operations
 * This is a port in the hexagonal architecture that will be implemented by infrastructure adapters
 */
export interface IOrganizationRepository {
  /**
   * Retrieve all organizations from the repository
   * @returns Observable of an array of Organization entities
   */
  findAll(): Observable<Organization[]>;

  /**
   * Find an organization by its unique identifier
   * @param id The organization ID to search for
   * @returns Observable of the Organization entity if found, null otherwise
   */
  findById(id: string): Observable<Organization | null>;

  /**
   * Create a new organization in the repository
   * @param organization The Organization entity to create
   * @returns Observable of the created Organization entity
   */
  create(organization: Organization): Observable<Organization>;

  /**
   * Update an existing organization in the repository
   * @param organization The Organization entity with updated data
   * @returns Observable of the updated Organization entity
   */
  update(organization: Organization): Observable<Organization>;

  /**
   * Delete an organization from the repository
   * @param id The ID of the organization to delete
   * @returns Observable that completes when the deletion is successful
   */
  delete(id: string): Observable<void>;
}
