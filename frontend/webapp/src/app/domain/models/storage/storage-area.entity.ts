import { Coordinates } from '../shared/coordinates.value-object';
import { Dimensions } from '../shared/dimensions.value-object';
import { StorageAreaType } from './storage-area-type.entity';
import { Dock } from '../dock/dock.entity';

/**
 * StorageArea Entity
 * Represents a storage area in the port management system
 * Contains business logic for capacity management and dock associations
 */
export class StorageArea {
  constructor(
    public readonly id: string,
    public readonly name: string,
    public readonly coordinates: Coordinates,
    public readonly dimensions: Dimensions,
    public readonly capacity: number,
    public readonly storageAreaType: StorageAreaType,
    public occupancy: number = 0,
    public readonly servedDocksDistances: Map<string, number> = new Map(),
  ) {
    // Validation
    if (!id || id.trim().length === 0) {
      throw new Error('StorageArea ID cannot be empty');
    }
    if (!name || name.trim().length === 0) {
      throw new Error('StorageArea name cannot be empty');
    }
    if (!coordinates) {
      throw new Error('StorageArea coordinates cannot be null or undefined');
    }
    if (!dimensions) {
      throw new Error('StorageArea dimensions cannot be null or undefined');
    }
    if (!Number.isFinite(capacity) || capacity <= 0) {
      throw new Error('StorageArea capacity must be a positive number');
    }
    if (!storageAreaType) {
      throw new Error('StorageArea type cannot be null or undefined');
    }
    if (!Number.isFinite(occupancy) || occupancy < 0) {
      throw new Error('StorageArea occupancy must be a non-negative number');
    }
    if (occupancy > capacity) {
      throw new Error('StorageArea occupancy cannot exceed capacity');
    }
    if (!servedDocksDistances) {
      throw new Error('Served docks distances cannot be null or undefined');
    }
  }

  /**
   * Business logic method to check if the storage area has available capacity
   * @returns true if there is available capacity, false otherwise
   */
  hasAvailableCapacity(): boolean {
    return this.occupancy < this.capacity;
  }

  /**
   * Get the available capacity
   * @returns the amount of available capacity
   */
  getAvailableCapacity(): number {
    return this.capacity - this.occupancy;
  }

  /**
   * Get the occupancy percentage
   * @returns the occupancy as a percentage (0-100)
   */
  getOccupancyPercentage(): number {
    return (this.occupancy / this.capacity) * 100;
  }

  /**
   * Add occupancy to the storage area
   * @param volume The volume to add
   */
  addOccupancy(volume: number): void {
    if (!Number.isFinite(volume) || volume <= 0) {
      throw new Error('Volume must be a positive number');
    }
    if (this.getAvailableCapacity() < volume) {
      throw new Error('Insufficient capacity to add this volume');
    }
    this.occupancy += volume;
  }

  /**
   * Remove occupancy from the storage area
   * @param volume The volume to remove
   */
  removeOccupancy(volume: number): void {
    if (!Number.isFinite(volume) || volume <= 0) {
      throw new Error('Volume must be a positive number');
    }
    if (volume > this.occupancy) {
      throw new Error('Cannot remove more volume than current occupancy');
    }
    this.occupancy -= volume;
  }

  /**
   * Check if this storage area serves a specific dock
   * @param dockId The dock ID to check
   * @returns true if the dock is served, false otherwise
   */
  servesDock(dockId: string): boolean {
    if (!dockId || dockId.trim().length === 0) {
      return false;
    }
    return this.servedDocksDistances.has(dockId);
  }

  /**
   * Get the distance to a served dock
   * @param dockId The dock ID
   * @returns the distance to the dock, or undefined if the dock is not served
   */
  getDistanceToDock(dockId: string): number | undefined {
    if (!dockId || dockId.trim().length === 0) {
      return undefined;
    }
    return this.servedDocksDistances.get(dockId);
  }

  /**
   * Get all served dock IDs
   * @returns array of dock IDs that this storage area serves
   */
  getServedDockIds(): string[] {
    return Array.from(this.servedDocksDistances.keys());
  }

  equals(other: StorageArea): boolean {
    if (!other) {
      return false;
    }
    return this.id === other.id;
  }

  toString(): string {
    return `${this.name} (${this.id}) - ${this.occupancy}/${this.capacity} [${this.storageAreaType.name}]`;
  }

  /**
   * Get the total volume of the storage area
   */
  getTotalVolume(): number {
    return this.dimensions.getVolume();
  }
}
