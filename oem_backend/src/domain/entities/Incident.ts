import { IncidentId } from '../value-objects/IncidentId';
import { Severity } from '../value-objects/Severity';
import { ValidationError } from '../../shared/errors';

/**
 * Incident status enum
 */
export enum IncidentStatus {
  OPEN = 'OPEN',
  IN_PROGRESS = 'IN_PROGRESS',
  RESOLVED = 'RESOLVED',
  CLOSED = 'CLOSED'
}

/**
 * VVE Association Type enum
 * Defines how VVEs are associated to an incident
 */
export enum VveAssociationType {
  ALL_ACTIVE = 'ALL_ACTIVE',     // Dynamically references all active VVEs
  SPECIFIC = 'SPECIFIC',          // Manually selected VVEs
  UPCOMING = 'UPCOMING'           // Planned VVEs for the same day/period
}

/**
 * Note attached to an incident
 */
export interface IncidentNote {
  text: string;
  addedAt: Date;
  addedBy: string;
}

/**
 * Incident Entity
 * Represents an unexpected event or disruption during vessel visit execution
 * Domain entity with business logic - framework independent
 */
export class Incident {
  private id: IncidentId;
  private incidentTypeId: string;
  private startTime: Date;
  private endTime: Date | null;
  private durationMinutes: number | null;
  private severity: Severity;
  private description: string;
  private status: IncidentStatus;
  private affectedVveIds: string[];
  private vveAssociationType: VveAssociationType;
  private createdBy: string;
  private notes: IncidentNote[];
  private createdAt: Date;
  private updatedAt: Date;

  constructor(props: {
    id: IncidentId;
    incidentTypeId: string;
    startTime: Date;
    endTime?: Date | null;
    durationMinutes?: number | null;
    severity: Severity;
    description: string;
    status?: IncidentStatus;
    affectedVveIds?: string[];
    vveAssociationType?: VveAssociationType;
    createdBy: string;
    notes?: IncidentNote[];
    createdAt?: Date;
    updatedAt?: Date;
  }) {
    this.id = props.id;
    this.incidentTypeId = props.incidentTypeId;
    this.startTime = props.startTime;
    this.endTime = props.endTime || null;
    this.durationMinutes = props.durationMinutes || null;
    this.severity = props.severity;
    this.description = props.description;
    this.status = props.status || IncidentStatus.OPEN;
    this.affectedVveIds = props.affectedVveIds || [];
    this.vveAssociationType = props.vveAssociationType || VveAssociationType.SPECIFIC;
    this.createdBy = props.createdBy;
    this.notes = props.notes || [];
    this.createdAt = props.createdAt || new Date();
    this.updatedAt = props.updatedAt || new Date();

    this.validate();
  }

  /**
   * Validate incident data
   */
  validate(): void {
    if (!this.incidentTypeId || this.incidentTypeId.trim().length === 0) {
      throw new ValidationError('incidentTypeId', 'Incident type ID is required');
    }

    if (!this.startTime || !(this.startTime instanceof Date)) {
      throw new ValidationError('startTime', 'Start time must be a valid date');
    }

    if (this.endTime && !(this.endTime instanceof Date)) {
      throw new ValidationError('endTime', 'End time must be a valid date');
    }

    if (this.endTime && this.endTime < this.startTime) {
      throw new ValidationError('endTime', 'End time must be after start time');
    }

    if (!this.description || this.description.trim().length === 0) {
      throw new ValidationError('description', 'Description is required');
    }

    if (this.description.length > 1000) {
      throw new ValidationError('description', 'Description cannot exceed 1000 characters');
    }

    if (!this.createdBy || this.createdBy.trim().length === 0) {
      throw new ValidationError('createdBy', 'Created by is required');
    }

    // Validate severity is a valid enum value
    if (!Object.values(Severity).includes(this.severity)) {
      throw new ValidationError('severity', `Severity must be one of: ${Object.values(Severity).join(', ')}`);
    }

    // Validate status is a valid enum value
    if (!Object.values(IncidentStatus).includes(this.status)) {
      throw new ValidationError('status', `Status must be one of: ${Object.values(IncidentStatus).join(', ')}`);
    }

    // Validate VVE association type
    if (!Object.values(VveAssociationType).includes(this.vveAssociationType)) {
      throw new ValidationError('vveAssociationType', `VVE association type must be one of: ${Object.values(VveAssociationType).join(', ')}`);
    }

    // Validate VVE IDs format for SPECIFIC type
    if (this.vveAssociationType === VveAssociationType.SPECIFIC) {
      for (const vveId of this.affectedVveIds) {
        if (!/^VVE\d{7}$/.test(vveId)) {
          throw new ValidationError('affectedVveIds', `Invalid VVE ID format: ${vveId}. Expected format: VVE0000001`);
        }
      }
    }
  }

  /**
   * Add a note to the incident
   */
  addNote(text: string, addedBy: string): void {
    if (!text || text.trim().length === 0) {
      throw new ValidationError('note', 'Note text cannot be empty');
    }

    if (!addedBy || addedBy.trim().length === 0) {
      throw new ValidationError('addedBy', 'Note author is required');
    }

    const note: IncidentNote = {
      text: text.trim(),
      addedAt: new Date(),
      addedBy: addedBy
    };

    this.notes.push(note);
    this.updatedAt = new Date();
  }

  /**
   * Update incident status
   */
  updateStatus(newStatus: IncidentStatus): void {
    if (!Object.values(IncidentStatus).includes(newStatus)) {
      throw new ValidationError('status', `Status must be one of: ${Object.values(IncidentStatus).join(', ')}`);
    }

    this.status = newStatus;
    this.updatedAt = new Date();
  }

  /**
   * Update incident severity
   */
  updateSeverity(newSeverity: Severity): void {
    if (!Object.values(Severity).includes(newSeverity)) {
      throw new ValidationError('severity', `Severity must be one of: ${Object.values(Severity).join(', ')}`);
    }

    this.severity = newSeverity;
    this.updatedAt = new Date();
  }

  /**
   * Update incident type ID
   */
  updateIncidentTypeId(newIncidentTypeId: string): void {
    if (!newIncidentTypeId || newIncidentTypeId.trim().length === 0) {
      throw new ValidationError('incidentTypeId', 'Incident type ID is required');
    }

    this.incidentTypeId = newIncidentTypeId;
    this.updatedAt = new Date();
  }

  /**
   * Update start time
   */
  updateStartTime(newStartTime: Date): void {
    if (!newStartTime || !(newStartTime instanceof Date)) {
      throw new ValidationError('startTime', 'Start time must be a valid date');
    }

    if (this.endTime && newStartTime > this.endTime) {
      throw new ValidationError('startTime', 'Start time must be before end time');
    }

    this.startTime = newStartTime;

    // Recalculate duration if end time is set
    if (this.endTime) {
      this.durationMinutes = Math.round((this.endTime.getTime() - this.startTime.getTime()) / (1000 * 60));
    }

    this.updatedAt = new Date();
  }

  /**
   * Update description
   */
  updateDescription(newDescription: string): void {
    if (!newDescription || newDescription.trim().length === 0) {
      throw new ValidationError('description', 'Description is required');
    }

    if (newDescription.length > 1000) {
      throw new ValidationError('description', 'Description cannot exceed 1000 characters');
    }

    this.description = newDescription;
    this.updatedAt = new Date();
  }

  /**
   * Update VVE association type
   */
  updateVveAssociationType(newType: VveAssociationType): void {
    if (!Object.values(VveAssociationType).includes(newType)) {
      throw new ValidationError('vveAssociationType', `VVE association type must be one of: ${Object.values(VveAssociationType).join(', ')}`);
    }

    this.vveAssociationType = newType;
    this.updatedAt = new Date();
  }

  /**
   * Update affected VVE IDs
   */
  updateAffectedVveIds(newVveIds: string[]): void {
    // Validate VVE IDs format
    for (const vveId of newVveIds) {
      if (!/^VVE\d{7}$/.test(vveId)) {
        throw new ValidationError('affectedVveIds', `Invalid VVE ID format: ${vveId}. Expected format: VVE0000001`);
      }
    }

    this.affectedVveIds = [...newVveIds];
    this.updatedAt = new Date();
  }

  // Getters
  getId(): IncidentId {
    return this.id;
  }

  getIncidentTypeId(): string {
    return this.incidentTypeId;
  }

  getStartTime(): Date {
    return new Date(this.startTime);
  }

  getEndTime(): Date | null {
    return this.endTime ? new Date(this.endTime) : null;
  }

  getDurationMinutes(): number | null {
    return this.durationMinutes;
  }

  getSeverity(): Severity {
    return this.severity;
  }

  getDescription(): string {
    return this.description;
  }

  getStatus(): IncidentStatus {
    return this.status;
  }

  getAffectedVveIds(): string[] {
    return [...this.affectedVveIds];
  }

  getVveAssociationType(): VveAssociationType {
    return this.vveAssociationType;
  }

  getCreatedBy(): string {
    return this.createdBy;
  }

  getNotes(): IncidentNote[] {
    // Return a copy to maintain immutability
    return [...this.notes];
  }

  getCreatedAt(): Date {
    return new Date(this.createdAt);
  }

  getUpdatedAt(): Date {
    return new Date(this.updatedAt);
  }

  /**
   * Check if incident is active (no end time set)
   */
  isActive(): boolean {
    return this.endTime === null;
  }

  /**
   * Check if incident is resolved
   */
  isResolved(): boolean {
    return this.status === IncidentStatus.RESOLVED || this.status === IncidentStatus.CLOSED;
  }

  /**
   * Check if incident is critical
   */
  isCritical(): boolean {
    return this.severity === Severity.CRITICAL;
  }

  /**
   * Resolve the incident by setting end time and computing duration
   */
  resolve(endTime: Date): void {
    if (this.endTime !== null) {
      throw new ValidationError('endTime', 'Incident is already resolved');
    }

    if (endTime < this.startTime) {
      throw new ValidationError('endTime', 'End time must be after start time');
    }

    this.endTime = endTime;
    this.durationMinutes = Math.round((endTime.getTime() - this.startTime.getTime()) / (1000 * 60));
    this.status = IncidentStatus.RESOLVED;
    this.updatedAt = new Date();
  }

  /**
   * Associate a VVE with this incident
   */
  associateVve(vveId: string): void {
    if (!/^VVE\d{7}$/.test(vveId)) {
      throw new ValidationError('vveId', `Invalid VVE ID format: ${vveId}. Expected format: VVE0000001`);
    }

    if (this.affectedVveIds.includes(vveId)) {
      throw new ValidationError('vveId', `VVE ${vveId} is already associated with this incident`);
    }

    this.affectedVveIds.push(vveId);
    // If adding specific VVEs, change association type to SPECIFIC
    if (this.vveAssociationType !== VveAssociationType.SPECIFIC) {
      this.vveAssociationType = VveAssociationType.SPECIFIC;
    }
    this.updatedAt = new Date();
  }

  /**
   * Detach a VVE from this incident
   */
  detachVve(vveId: string): void {
    const index = this.affectedVveIds.indexOf(vveId);
    if (index === -1) {
      throw new ValidationError('vveId', `VVE ${vveId} is not associated with this incident`);
    }

    this.affectedVveIds.splice(index, 1);
    this.updatedAt = new Date();
  }
}
