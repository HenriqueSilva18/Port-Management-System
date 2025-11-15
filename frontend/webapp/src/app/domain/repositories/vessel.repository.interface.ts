import { Observable } from 'rxjs';
import { Vessel } from '../models/vessel/vessel.entity';
import { IMO } from '../models/vessel/imo.value-object';

/**
 * IVesselRepository Interface
 * Defines the contract for vessel data access operations
 * This is a port in the hexagonal architecture that will be implemented by infrastructure adapters
 */
export interface IVesselRepository {
  /**
   * Retrieve all vessels from the repository
   * @returns Observable of an array of Vessel entities
   */
  findAll(): Observable<Vessel[]>;

  /**
   * Find a vessel by its IMO number
   * @param imo The IMO value object to search for
   * @returns Observable of the Vessel entity if found, null otherwise
   */
  findByIMO(imo: IMO): Observable<Vessel | null>;

  /**
   * Create a new vessel in the repository
   * @param vessel The Vessel entity to create
   * @returns Observable of the created Vessel entity
   */
  create(vessel: Vessel): Observable<Vessel>;

  /**
   * Update an existing vessel in the repository
   * @param vessel The Vessel entity with updated data
   * @returns Observable of the updated Vessel entity
   */
  update(vessel: Vessel): Observable<Vessel>;

  /**
   * Delete a vessel from the repository
   * @param imo The IMO value object of the vessel to delete
   * @returns Observable that completes when the deletion is successful
   */
  delete(imo: IMO): Observable<void>;
}
