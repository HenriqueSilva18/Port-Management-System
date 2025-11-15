/**
 * Organization Entity
 * Represents an organization (shipping company, cargo owner, etc.) in the port management system
 * Contains business logic for organization management
 */
export class Organization {
  constructor(
    public readonly id: string,
    public name: string,
    public readonly representatives: string[] = []
  ) {
    // Validation
    if (!id || id.trim().length === 0) {
      throw new Error('Organization ID cannot be empty');
    }
    if (!name || name.trim().length === 0) {
      throw new Error('Organization name cannot be empty');
    }
    if (!representatives) {
      throw new Error('Representatives array cannot be null or undefined');
    }
  }

  /**
   * Add a representative to the organization
   * @param representativeId The ID of the representative to add
   */
  addRepresentative(representativeId: string): void {
    if (!representativeId || representativeId.trim().length === 0) {
      throw new Error('Representative ID cannot be empty');
    }
    if (this.hasRepresentative(representativeId)) {
      throw new Error(`Representative ${representativeId} is already associated with this organization`);
    }
    this.representatives.push(representativeId);
  }

  /**
   * Remove a representative from the organization
   * @param representativeId The ID of the representative to remove
   */
  removeRepresentative(representativeId: string): void {
    if (!representativeId || representativeId.trim().length === 0) {
      throw new Error('Representative ID cannot be empty');
    }
    const index = this.representatives.indexOf(representativeId);
    if (index === -1) {
      throw new Error(`Representative ${representativeId} is not associated with this organization`);
    }
    this.representatives.splice(index, 1);
  }

  /**
   * Check if a representative is associated with this organization
   * @param representativeId The ID of the representative to check
   */
  hasRepresentative(representativeId: string): boolean {
    if (!representativeId || representativeId.trim().length === 0) {
      return false;
    }
    return this.representatives.includes(representativeId);
  }

  /**
   * Get the number of representatives
   */
  getRepresentativeCount(): number {
    return this.representatives.length;
  }

  /**
   * Update the organization name
   * @param newName The new name for the organization
   */
  updateName(newName: string): void {
    if (!newName || newName.trim().length === 0) {
      throw new Error('Organization name cannot be empty');
    }
    this.name = newName;
  }

  equals(other: Organization): boolean {
    if (!other) {
      return false;
    }
    return this.id === other.id;
  }

  toString(): string {
    return `${this.name} (${this.id}) - ${this.getRepresentativeCount()} representative(s)`;
  }
}
