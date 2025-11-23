/**
 * StorageAreaType Entity
 * Represents a type/category of storage area in the port management system
 */
export class StorageAreaType {
  constructor(
    public readonly id: string,
    public readonly name: string,
    public readonly description: string = ''
  ) {
    if (!id || id.trim().length === 0) {
      throw new Error('StorageAreaType ID cannot be empty');
    }
    if (!name || name.trim().length === 0) {
      throw new Error('StorageAreaType name cannot be empty');
    }
  }

  equals(other: StorageAreaType): boolean {
    if (!other) {
      return false;
    }
    return this.id === other.id;
  }

  toString(): string {
    return this.name;
  }
}
