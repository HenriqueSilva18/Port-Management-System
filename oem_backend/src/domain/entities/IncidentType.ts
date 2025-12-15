import { ValidationError } from '../../shared/errors';
import { IncidentTypeSeverity, isValidIncidentTypeSeverity } from '../value-objects/IncidentTypeSeverity';
import { IncidentTypeCode } from '../value-objects/IncidentTypeCode';

/**
 * Incident Type Entity
 * Represents a classification of incidents with hierarchical support (parent/child)
 * Domain entity with business logic - framework independent
 * 
 * As per US 4.1.12:
 * - Code: Unique alpha-numeric identifier (T-INC001 format)
 * - Name: Descriptive name
 * - Description: Detailed text
 * - Severity: Minor, Major, Critical classification
 * - ParentId: Reference to another Incident Type (nullable for root types)
 */
export class IncidentType {
  private code: IncidentTypeCode;
  private name: string;
  private description: string;
  private severity: IncidentTypeSeverity;
  private parentId: string | null;
  private createdAt: Date;

  constructor(props: {
    code: string | IncidentTypeCode;
    name: string;
    description: string;
    severity: IncidentTypeSeverity;
    parentId?: string | null;
    createdAt?: Date;
  }) {
    // Handle code as string or IncidentTypeCode
    this.code = props.code instanceof IncidentTypeCode
      ? props.code
      : new IncidentTypeCode(props.code);
    this.name = props.name;
    this.description = props.description;
    this.severity = props.severity;
    this.parentId = props.parentId ?? null;
    this.createdAt = props.createdAt || new Date();

    this.validate();
  }

  /**
   * Validate incident type data
   */
  validate(): void {
    // Code is validated by IncidentTypeCode value object

    if (!this.name || this.name.trim().length === 0) {
      throw new ValidationError('name', 'Name is required');
    }

    if (this.name.length > 100) {
      throw new ValidationError('name', 'Name cannot exceed 100 characters');
    }

    if (this.description && this.description.length > 500) {
      throw new ValidationError('description', 'Description cannot exceed 500 characters');
    }

    if (!isValidIncidentTypeSeverity(this.severity)) {
      throw new ValidationError(
        'severity',
        `Severity must be one of: ${Object.values(IncidentTypeSeverity).join(', ')}`
      );
    }

    // Validate parentId format if provided
    if (this.parentId && !IncidentTypeCode.isValid(this.parentId)) {
      throw new ValidationError(
        'parentId',
        'Parent ID must follow format T-INC001 (T-INC followed by 3 digits)'
      );
    }

    // Cannot be parent of itself
    if (this.parentId && this.parentId === this.code.getValue()) {
      throw new ValidationError('parentId', 'Incident type cannot be its own parent');
    }
  }

  // Getters
  getCode(): string {
    return this.code.getValue();
  }

  getCodeValueObject(): IncidentTypeCode {
    return this.code;
  }

  getName(): string {
    return this.name;
  }

  getDescription(): string {
    return this.description;
  }

  getSeverity(): IncidentTypeSeverity {
    return this.severity;
  }

  getParentId(): string | null {
    return this.parentId;
  }

  getCreatedAt(): Date {
    return new Date(this.createdAt);
  }

  /**
   * Check if this is a root incident type (no parent)
   */
  isRoot(): boolean {
    return this.parentId === null;
  }

  /**
   * Update the name
   */
  updateName(name: string): void {
    if (!name || name.trim().length === 0) {
      throw new ValidationError('name', 'Name is required');
    }
    if (name.length > 100) {
      throw new ValidationError('name', 'Name cannot exceed 100 characters');
    }
    this.name = name.trim();
  }

  /**
   * Update the description
   */
  updateDescription(description: string): void {
    if (description && description.length > 500) {
      throw new ValidationError('description', 'Description cannot exceed 500 characters');
    }
    this.description = description || '';
  }

  /**
   * Update the severity
   */
  updateSeverity(severity: IncidentTypeSeverity): void {
    if (!isValidIncidentTypeSeverity(severity)) {
      throw new ValidationError(
        'severity',
        `Severity must be one of: ${Object.values(IncidentTypeSeverity).join(', ')}`
      );
    }
    this.severity = severity;
  }

  /**
   * Update the parent reference
   * Note: Business logic should verify parent exists before calling this
   */
  updateParent(parentId: string | null): void {
    if (parentId) {
      if (!IncidentTypeCode.isValid(parentId)) {
        throw new ValidationError(
          'parentId',
          'Parent ID must follow format T-INC001 (T-INC followed by 3 digits)'
        );
      }
      if (parentId === this.code.getValue()) {
        throw new ValidationError('parentId', 'Incident type cannot be its own parent');
      }
    }
    this.parentId = parentId;
  }
}
