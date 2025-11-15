/**
 * PhysicalResource Entity
 * Represents a physical resource (equipment, machinery, etc.) in the port management system
 * Contains business logic for resource management and assignment
 */
export class PhysicalResource {
  constructor(
    public readonly id: string,
    public readonly name: string,
    public readonly type: string,
    public status: string,
    public assignedArea?: string
  ) {
    // Validation
    if (!id || id.trim().length === 0) {
      throw new Error('PhysicalResource ID cannot be empty');
    }
    if (!name || name.trim().length === 0) {
      throw new Error('PhysicalResource name cannot be empty');
    }
    if (!type || type.trim().length === 0) {
      throw new Error('PhysicalResource type cannot be empty');
    }
    if (!status || status.trim().length === 0) {
      throw new Error('PhysicalResource status cannot be empty');
    }
  }

  /**
   * Assign this resource to a specific area
   * @param areaId The ID of the area to assign to
   */
  assignTo(areaId: string): void {
    if (!areaId || areaId.trim().length === 0) {
      throw new Error('Area ID cannot be empty when assigning a resource');
    }
    this.assignedArea = areaId;
  }

  /**
   * Unassign this resource from its current area
   */
  unassign(): void {
    this.assignedArea = undefined;
  }

  /**
   * Check if the resource is currently assigned to an area
   */
  isAssigned(): boolean {
    return this.assignedArea !== undefined && this.assignedArea.trim().length > 0;
  }

  /**
   * Update the status of the resource
   * @param newStatus The new status to set
   */
  updateStatus(newStatus: string): void {
    if (!newStatus || newStatus.trim().length === 0) {
      throw new Error('Resource status cannot be empty');
    }
    this.status = newStatus;
  }

  equals(other: PhysicalResource): boolean {
    if (!other) {
      return false;
    }
    return this.id === other.id;
  }

  toString(): string {
    const assignmentInfo = this.isAssigned() ? ` - Assigned to: ${this.assignedArea}` : ' - Unassigned';
    return `${this.name} (${this.type}) - Status: ${this.status}${assignmentInfo}`;
  }
}
