import { IncidentId } from '../value-objects/IncidentId';
import { VesselVisitExecutionId } from '../value-objects/VesselVisitExecutionId';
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
  private vesselVisitExecutionId: VesselVisitExecutionId;
  private incidentTypeId: string;
  private occurredAt: Date;
  private severity: Severity;
  private description: string;
  private status: IncidentStatus;
  private notes: IncidentNote[];
  private createdAt: Date;
  private updatedAt: Date;

  constructor(props: {
    id: IncidentId;
    vesselVisitExecutionId: VesselVisitExecutionId;
    incidentTypeId: string;
    occurredAt: Date;
    severity: Severity;
    description: string;
    status?: IncidentStatus;
    notes?: IncidentNote[];
    createdAt?: Date;
    updatedAt?: Date;
  }) {
    this.id = props.id;
    this.vesselVisitExecutionId = props.vesselVisitExecutionId;
    this.incidentTypeId = props.incidentTypeId;
    this.occurredAt = props.occurredAt;
    this.severity = props.severity;
    this.description = props.description;
    this.status = props.status || IncidentStatus.OPEN;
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

    if (!this.occurredAt || !(this.occurredAt instanceof Date)) {
      throw new ValidationError('occurredAt', 'Occurred at must be a valid date');
    }

    if (!this.description || this.description.trim().length === 0) {
      throw new ValidationError('description', 'Description is required');
    }

    if (this.description.length > 1000) {
      throw new ValidationError('description', 'Description cannot exceed 1000 characters');
    }

    // Validate severity is a valid enum value
    if (!Object.values(Severity).includes(this.severity)) {
      throw new ValidationError('severity', `Severity must be one of: ${Object.values(Severity).join(', ')}`);
    }

    // Validate status is a valid enum value
    if (!Object.values(IncidentStatus).includes(this.status)) {
      throw new ValidationError('status', `Status must be one of: ${Object.values(IncidentStatus).join(', ')}`);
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

  // Getters
  getId(): IncidentId {
    return this.id;
  }

  getVesselVisitExecutionId(): VesselVisitExecutionId {
    return this.vesselVisitExecutionId;
  }

  getIncidentTypeId(): string {
    return this.incidentTypeId;
  }

  getOccurredAt(): Date {
    return new Date(this.occurredAt);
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
}
