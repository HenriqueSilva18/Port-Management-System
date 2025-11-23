/**
 * VesselType Entity
 * Represents a type/category of vessel (e.g., Container Ship, Tanker, Bulk Carrier)
 */
export class VesselType {
  constructor(
    public readonly id: string,
    public readonly name: string,
    public readonly description: string,
    public readonly capacity?: number,
    public readonly maxBays?: number,
    public readonly maxRows?: number,
    public readonly maxTier?: number
  ) {
    if (!id || id.trim().length === 0) {
      throw new Error('VesselType id cannot be empty');
    }
    if (!name || name.trim().length === 0) {
      throw new Error('VesselType name cannot be empty');
    }
  }

  equals(other: VesselType): boolean {
    if (!other) {
      return false;
    }
    return this.id === other.id;
  }

  toString(): string {
    return `${this.name} (${this.id})`;
  }
}
