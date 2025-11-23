import { Observable } from 'rxjs';
import { VesselType } from '../models/vessel/vessel-type.entity';

/**
 * Filters for searching vessel types
 */
export interface VesselTypeFilters {
  nameFilter?: string;
  descriptionFilter?: string;
}

/**
 * IVesselTypeRepository Interface
 * Defines the contract for vessel type data access operations
 * This is a port in the hexagonal architecture that will be implemented by infrastructure adapters
 */
export interface IVesselTypeRepository {
  /**
   * Search for vessel types with optional filters
   * @param filters Optional filters for name and description
   * @returns Observable of an array of VesselType entities
   */
  search(filters?: VesselTypeFilters): Observable<VesselType[]>;

  /**
   * Find a vessel type by its name
   * @param name The name of the vessel type to search for
   * @returns Observable of the VesselType entity if found, null otherwise
   */
  findByName(name: string): Observable<VesselType | null>;

  /**
   * Create a new vessel type in the repository
   * @param vesselType The VesselType entity to create
   * @returns Observable of the created VesselType entity
   */
  create(vesselType: VesselType): Observable<VesselType>;

  /**
   * Update an existing vessel type in the repository
   * @param name The name of the vessel type to update
   * @param vesselType The VesselType entity with updated data
   * @returns Observable of the updated VesselType entity
   */
  update(name: string, vesselType: Partial<VesselType>): Observable<VesselType>;
}
