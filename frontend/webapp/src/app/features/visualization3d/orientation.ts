import { Vector2 } from 'three';

/**
 * Orientation class represents camera orientation with horizontal and vertical angles.
 * Extends THREE.Vector2 where x = horizontal angle, y = vertical angle (in degrees).
 */
export class Orientation extends Vector2 {
  constructor(h: number = 0, v: number = 0) {
    super(h, v);
  }

  /**
   * Horizontal angle (in degrees)
   */
  get h(): number {
    return this.x;
  }

  set h(value: number) {
    this.x = value;
  }

  /**
   * Vertical angle (in degrees)
   */
  get v(): number {
    return this.y;
  }

  set v(value: number) {
    this.y = value;
  }

  /**
   * Clamps the orientation values between min and max
   * @param min - Minimum orientation values
   * @param max - Maximum orientation values
   * @returns This orientation (for chaining)
   */
  override clamp(min: Orientation, max: Orientation): this {
    this.x = Math.max(min.h, Math.min(max.h, this.x));
    this.y = Math.max(min.v, Math.min(max.v, this.y));
    return this;
  }

  /**
   * Adds another orientation to this one
   * @param orientation - Orientation to add
   * @returns This orientation (for chaining)
   */
  override add(orientation: Orientation): this {
    this.x += orientation.h;
    this.y += orientation.v;
    return this;
  }

  /**
   * Creates a copy of this orientation
   * @returns New Orientation instance with same values
   */
  override clone(): this {
    return new Orientation(this.h, this.v) as this;
  }

  /**
   * Copies values from another orientation
   * @param orientation - Orientation to copy from
   * @returns This orientation (for chaining)
   */
  override copy(orientation: Orientation): this {
    this.h = orientation.h;
    this.v = orientation.v;
    return this;
  }
}
