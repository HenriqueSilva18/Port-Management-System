/**
 * Coordinates Value Object
 * Represents a 3D position in space
 */
export class Coordinates {
  constructor(
    public readonly x: number,
    public readonly y: number,
    public readonly z: number
  ) {
    if (!this.isValid()) {
      throw new Error('Invalid coordinates. All values must be finite numbers.');
    }
  }

  private isValid(): boolean {
    return (
      Number.isFinite(this.x) &&
      Number.isFinite(this.y) &&
      Number.isFinite(this.z)
    );
  }

  equals(other: Coordinates): boolean {
    if (!other) {
      return false;
    }
    return this.x === other.x && this.y === other.y && this.z === other.z;
  }

  toString(): string {
    return `(${this.x}, ${this.y}, ${this.z})`;
  }

  distanceTo(other: Coordinates): number {
    const dx = this.x - other.x;
    const dy = this.y - other.y;
    const dz = this.z - other.z;
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }
}
