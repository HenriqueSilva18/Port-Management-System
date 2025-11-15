import { Observable } from 'rxjs';
import { Dock } from '../models/dock/dock.entity';

/**
 * IDockRepository Interface
 * Defines the contract for dock data access operations
 * This is a port in the hexagonal architecture that will be implemented by infrastructure adapters
 */
export interface IDockRepository {
  /**
   * Retrieve all docks from the repository
   * @returns Observable of an array of Dock entities
   */
  findAll(): Observable<Dock[]>;

  /**
   * Find a dock by its unique identifier
   * @param id The dock ID to search for
   * @returns Observable of the Dock entity if found, null otherwise
   */
  findById(id: string): Observable<Dock | null>;

  /**
   * Create a new dock in the repository
   * @param dock The Dock entity to create
   * @returns Observable of the created Dock entity
   */
  create(dock: Dock): Observable<Dock>;

  /**
   * Update an existing dock in the repository
   * @param dock The Dock entity with updated data
   * @returns Observable of the updated Dock entity
   */
  update(dock: Dock): Observable<Dock>;

  /**
   * Delete a dock from the repository
   * @param id The ID of the dock to delete
   * @returns Observable that completes when the deletion is successful
   */
  delete(id: string): Observable<void>;
}
