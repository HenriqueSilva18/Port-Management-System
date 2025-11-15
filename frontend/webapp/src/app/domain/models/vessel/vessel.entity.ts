import { IMO } from './imo.value-object';
import { VesselType } from './vessel-type.entity';

/**
 * Vessel Entity
 * Represents a vessel/ship in the port management system
 */
export class Vessel {
  constructor(
    public readonly imo: IMO,
    public readonly name: string,
    public readonly owner: string,
    public readonly vesselType: VesselType
  ) {
    if (!imo) {
      throw new Error('Vessel IMO cannot be null or undefined');
    }
    if (!name || name.trim().length === 0) {
      throw new Error('Vessel name cannot be empty');
    }
    if (!owner || owner.trim().length === 0) {
      throw new Error('Vessel owner cannot be empty');
    }
    if (!vesselType) {
      throw new Error('Vessel type cannot be null or undefined');
    }
  }

  /**
   * Business logic method to check if this vessel can dock at a given dock
   * @param dock The dock to check compatibility with
   * @returns true if the dock allows this vessel type, false otherwise
   */
  canDockAt(dock: { allowedVesselTypes: VesselType[] }): boolean {
    return dock.allowedVesselTypes.some(type => type.equals(this.vesselType));
  }

  equals(other: Vessel): boolean {
    if (!other) {
      return false;
    }
    return this.imo.equals(other.imo);
  }

  toString(): string {
    return `${this.name} (${this.imo.toString()})`;
  }
}
