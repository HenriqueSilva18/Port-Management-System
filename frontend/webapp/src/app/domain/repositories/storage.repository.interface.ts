import { Observable } from 'rxjs';
import { StorageArea } from '../models/storage/storage-area.entity';

/**
 * IStorageRepository Interface
 * Defines the contract for storage area and warehouse data access operations
 * This is a port in the hexagonal architecture that will be implemented by infrastructure adapters
 * Note: This interface handles both StorageArea and Warehouse entities as they share similar operations
 */
export interface IStorageRepository {
  /**
   * Retrieve all storage areas from the repository
   * @returns Observable of an array of StorageArea entities
   */
  findAll(): Observable<StorageArea[]>;

  /**
   * Find a storage area by its unique identifier
   * @param id The storage area ID to search for
   * @returns Observable of the StorageArea entity if found, null otherwise
   */
  findById(id: string): Observable<StorageArea | null>;

  /**
   * Find storage areas that serve a specific dock
   * @param dockId The dock ID to search for
   * @returns Observable of an array of StorageArea entities that serve the dock
   */
  findByServedDock(dockId: string): Observable<StorageArea[]>;

  /**
   * Find storage areas with available capacity
   * @param minimumCapacity Optional minimum available capacity required
   * @returns Observable of an array of StorageArea entities with available capacity
   */
  findWithAvailableCapacity(minimumCapacity?: number): Observable<StorageArea[]>;

  /**
   * Create a new storage area in the repository
   * @param storageArea The StorageArea entity to create
   * @returns Observable of the created StorageArea entity
   */
  create(storageArea: StorageArea): Observable<StorageArea>;

  /**
   * Update an existing storage area in the repository
   * @param storageArea The StorageArea entity with updated data
   * @returns Observable of the updated StorageArea entity
   */
  update(storageArea: StorageArea): Observable<StorageArea>;

  /**
   * Delete a storage area from the repository
   * @param id The ID of the storage area to delete
   * @returns Observable that completes when the deletion is successful
   */
  delete(id: string): Observable<void>;
}
