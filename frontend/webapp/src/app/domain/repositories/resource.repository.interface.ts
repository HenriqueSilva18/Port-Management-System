import { Observable } from 'rxjs';
import { PhysicalResource } from '../models/resource/physical-resource.entity';

/**
 * IResourceRepository Interface
 * Defines the contract for physical resource data access operations
 * This is a port in the hexagonal architecture that will be implemented by infrastructure adapters
 */
export interface IResourceRepository {
  /**
   * Retrieve all physical resources from the repository
   * @returns Observable of an array of PhysicalResource entities
   */
  findAll(): Observable<PhysicalResource[]>;

  /**
   * Find a physical resource by its unique identifier
   * @param id The resource ID to search for
   * @returns Observable of the PhysicalResource entity if found, null otherwise
   */
  findById(id: string): Observable<PhysicalResource | null>;

  /**
   * Find all physical resources of a specific type
   * @param type The resource type to filter by
   * @returns Observable of an array of PhysicalResource entities
   */
  findByType(type: string): Observable<PhysicalResource[]>;

  /**
   * Find all physical resources assigned to a specific area
   * @param areaId The area ID to filter by
   * @returns Observable of an array of PhysicalResource entities
   */
  findByAssignedArea(areaId: string): Observable<PhysicalResource[]>;

  /**
   * Find all physical resources with a specific status
   * @param status The resource status to filter by
   * @returns Observable of an array of PhysicalResource entities
   */
  findByStatus(status: string): Observable<PhysicalResource[]>;

  /**
   * Create a new physical resource in the repository
   * @param resource The PhysicalResource entity to create
   * @returns Observable of the created PhysicalResource entity
   */
  create(resource: PhysicalResource): Observable<PhysicalResource>;

  /**
   * Update an existing physical resource in the repository
   * @param resource The PhysicalResource entity with updated data
   * @returns Observable of the updated PhysicalResource entity
   */
  update(resource: PhysicalResource): Observable<PhysicalResource>;

  /**
   * Delete a physical resource from the repository
   * @param id The ID of the resource to delete
   * @returns Observable that completes when the deletion is successful
   */
  delete(id: string): Observable<void>;
}
