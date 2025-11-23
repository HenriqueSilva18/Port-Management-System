/**
 * Dimensions Value Object
 * Represents the physical dimensions of an object in 3D space
 */
export class Dimensions {
  constructor(
    public readonly width: number,
    public readonly height: number,
    public readonly depth: number
  ) {
    if (!this.isValid()) {
      throw new Error('Invalid dimensions. All values must be positive finite numbers.');
    }
  }

  private isValid(): boolean {
    return (
      Number.isFinite(this.width) && this.width > 0 &&
      Number.isFinite(this.height) && this.height > 0 &&
      Number.isFinite(this.depth) && this.depth > 0
    );
  }

  equals(other: Dimensions): boolean {
    if (!other) {
      return false;
    }
    return (
      this.width === other.width &&
      this.height === other.height &&
      this.depth === other.depth
    );
  }

  toString(): string {
    return `${this.width} x ${this.height} x ${this.depth}`;
  }

  getVolume(): number {
    return this.width * this.height * this.depth;
  }

  canFit(other: Dimensions): boolean {
    return (
      this.width >= other.width &&
      this.height >= other.height &&
      this.depth >= other.depth
    );
  }
}
