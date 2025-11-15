import { Coordinates } from '../shared/coordinates.value-object';
import { Dimensions } from '../shared/dimensions.value-object';
import { VesselType } from '../vessel/vessel-type.entity';
import { Vessel } from '../vessel/vessel.entity';

/**
 * Dock Entity
 * Represents a dock/berth in the port management system
 * Contains business logic for vessel accommodation
 */
export class Dock {
  constructor(
    public readonly id: string,
    public readonly name: string,
    public readonly location: string,
    public readonly coordinates: Coordinates,
    public readonly dimensions: Dimensions,
    public readonly allowedVesselTypes: VesselType[] = []
  ) {
    // Validation
    if (!id || id.trim().length === 0) {
      throw new Error('Dock ID cannot be empty');
    }
    if (!name || name.trim().length === 0) {
      throw new Error('Dock name cannot be empty');
    }
    if (!location || location.trim().length === 0) {
      throw new Error('Dock location cannot be empty');
    }
    if (!coordinates) {
      throw new Error('Dock coordinates cannot be null or undefined');
    }
    if (!dimensions) {
      throw new Error('Dock dimensions cannot be null or undefined');
    }
    if (!allowedVesselTypes) {
      throw new Error('Allowed vessel types cannot be null or undefined');
    }
  }

  /**
   * Business logic method to check if this dock can accommodate a given vessel
   * @param vessel The vessel to check compatibility with
   * @returns true if the dock can accommodate the vessel, false otherwise
   */
  canAccommodate(vessel: Vessel): boolean {
    if (!vessel) {
      return false;
    }
    // A dock can accommodate a vessel if the vessel's type is in the allowed types
    return this.allowedVesselTypes.some(type => type.equals(vessel.vesselType));
  }

  equals(other: Dock): boolean {
    if (!other) {
      return false;
    }
    return this.id === other.id;
  }

  toString(): string {
    return `${this.name} (${this.id}) at ${this.location}`;
  }

  /**
   * Calculate the distance to another dock
   */
  distanceTo(other: Dock): number {
    if (!other) {
      throw new Error('Cannot calculate distance to null or undefined dock');
    }
    return this.coordinates.distanceTo(other.coordinates);
  }

  /**
   * Get the total area of the dock
   */
  getArea(): number {
    return this.dimensions.getVolume();
  }
}
