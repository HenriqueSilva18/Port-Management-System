/**
 * Testes Funcionais de Caixa Opaca com SUT = Classe
 * User Story 4.1.13: Record and manage incidents that affect port operations
 * 
 * Acceptance Criteria:
 * - Each incident record must include: unique generated ID, reference to Incident Type,
 *   start and end timestamps, severity level, free-text description, responsible user
 * - An incident may affect: all ongoing VVEs, specific VVEs, or upcoming VVEs
 * - When resolved (end time set), duration must be computed automatically
 */

import { Incident, IncidentStatus, VveAssociationType } from '../../../../src/domain/entities/Incident';
import { IncidentId } from '../../../../src/domain/value-objects/IncidentId';
import { Severity } from '../../../../src/domain/value-objects/Severity';
import { ValidationError } from '../../../../src/shared/errors';

describe('Incident Entity - Domain Tests (US 4.1.13)', () => {
  
  // Helper function to create valid Incident props
  const createValidProps = (overrides: Partial<{
    id: IncidentId;
    incidentTypeId: string;
    startTime: Date;
    endTime: Date | null;
    severity: Severity;
    description: string;
    status: IncidentStatus;
    affectedVveIds: string[];
    vveAssociationType: VveAssociationType;
    createdBy: string;
  }> = {}) => ({
    id: new IncidentId('INC0000001'),
    incidentTypeId: 'T-INC001',
    startTime: new Date('2025-12-30T10:00:00Z'),
    severity: Severity.MAJOR,
    description: 'Equipment malfunction on crane #3',
    createdBy: 'operator@port.com',
    ...overrides
  });

  describe('Constructor - Happy Path', () => {
    /**
     * Test: Successful creation with valid parameters
     * AC: Each incident record must include unique ID, incident type, timestamps, severity, description, creator
     */
    it('should create Incident with valid parameters', () => {
      const props = createValidProps();
      
      const incident = new Incident(props);
      
      expect(incident).toBeDefined();
      expect(incident.getId().getValue()).toBe('INC0000001');
      expect(incident.getIncidentTypeId()).toBe('T-INC001');
      expect(incident.getStartTime()).toEqual(new Date('2025-12-30T10:00:00Z'));
      expect(incident.getSeverity()).toBe(Severity.MAJOR);
      expect(incident.getDescription()).toBe('Equipment malfunction on crane #3');
      expect(incident.getCreatedBy()).toBe('operator@port.com');
    });

    /**
     * Test: Initial status should be OPEN
     */
    it('should set initial status to OPEN', () => {
      const props = createValidProps();
      
      const incident = new Incident(props);
      
      expect(incident.getStatus()).toBe(IncidentStatus.OPEN);
    });

    /**
     * Test: Active incident (no end time) should be marked as active
     */
    it('should mark incident as active when no end time is set', () => {
      const props = createValidProps();
      
      const incident = new Incident(props);
      
      expect(incident.isActive()).toBe(true);
      expect(incident.getEndTime()).toBeNull();
      expect(incident.getDurationMinutes()).toBeNull();
    });

    /**
     * Test: Default VVE association type should be SPECIFIC
     */
    it('should set default VVE association type to SPECIFIC', () => {
      const props = createValidProps();
      
      const incident = new Incident(props);
      
      expect(incident.getVveAssociationType()).toBe(VveAssociationType.SPECIFIC);
    });

    /**
     * Test: CreatedAt and UpdatedAt should be set automatically
     */
    it('should set createdAt and updatedAt timestamps', () => {
      const beforeCreation = new Date();
      const props = createValidProps();
      
      const incident = new Incident(props);
      
      const afterCreation = new Date();
      expect(incident.getCreatedAt().getTime()).toBeGreaterThanOrEqual(beforeCreation.getTime());
      expect(incident.getCreatedAt().getTime()).toBeLessThanOrEqual(afterCreation.getTime());
    });

    /**
     * Test: Empty notes array by default
     */
    it('should initialize with empty notes array', () => {
      const props = createValidProps();
      
      const incident = new Incident(props);
      
      expect(incident.getNotes()).toEqual([]);
    });

    /**
     * Test: Empty affected VVEs array by default
     */
    it('should initialize with empty affected VVEs array', () => {
      const props = createValidProps();
      
      const incident = new Incident(props);
      
      expect(incident.getAffectedVveIds()).toEqual([]);
    });
  });

  describe('Severity Validation', () => {
    /**
     * Test: All severity levels should be accepted
     * AC: Severity level (e.g., minor, major, critical)
     */
    it('should accept MINOR severity', () => {
      const props = createValidProps({ severity: Severity.MINOR });
      
      const incident = new Incident(props);
      
      expect(incident.getSeverity()).toBe(Severity.MINOR);
    });

    it('should accept MAJOR severity', () => {
      const props = createValidProps({ severity: Severity.MAJOR });
      
      const incident = new Incident(props);
      
      expect(incident.getSeverity()).toBe(Severity.MAJOR);
    });

    it('should accept CRITICAL severity', () => {
      const props = createValidProps({ severity: Severity.CRITICAL });
      
      const incident = new Incident(props);
      
      expect(incident.getSeverity()).toBe(Severity.CRITICAL);
      expect(incident.isCritical()).toBe(true);
    });
  });

  describe('VVE Association Types', () => {
    /**
     * Test: Incident may affect all ongoing VVEs
     * AC: An incident may affect (i) all ongoing VVEs
     */
    it('should accept ALL_ACTIVE association type', () => {
      const props = createValidProps({ vveAssociationType: VveAssociationType.ALL_ACTIVE });
      
      const incident = new Incident(props);
      
      expect(incident.getVveAssociationType()).toBe(VveAssociationType.ALL_ACTIVE);
    });

    /**
     * Test: Incident may affect specific VVEs
     * AC: An incident may affect (ii) specific VVEs (manually selected)
     */
    it('should accept SPECIFIC association type with VVE IDs', () => {
      const props = createValidProps({
        vveAssociationType: VveAssociationType.SPECIFIC,
        affectedVveIds: ['VVE0000001', 'VVE0000002']
      });
      
      const incident = new Incident(props);
      
      expect(incident.getVveAssociationType()).toBe(VveAssociationType.SPECIFIC);
      expect(incident.getAffectedVveIds()).toEqual(['VVE0000001', 'VVE0000002']);
    });

    /**
     * Test: Incident may affect upcoming VVEs
     * AC: An incident may affect (iii) upcoming VVEs (planned for later execution)
     */
    it('should accept UPCOMING association type', () => {
      const props = createValidProps({ vveAssociationType: VveAssociationType.UPCOMING });
      
      const incident = new Incident(props);
      
      expect(incident.getVveAssociationType()).toBe(VveAssociationType.UPCOMING);
    });
  });

  describe('Required Fields Validation', () => {
    /**
     * Test: Incident type ID is required
     * AC: Reference to its Incident Type
     */
    it('should throw ValidationError when incidentTypeId is empty', () => {
      const props = createValidProps({ incidentTypeId: '' });
      
      expect(() => new Incident(props)).toThrow(ValidationError);
    });

    /**
     * Test: Description is required
     * AC: Free-text description
     */
    it('should throw ValidationError when description is empty', () => {
      const props = createValidProps({ description: '' });
      
      expect(() => new Incident(props)).toThrow(ValidationError);
    });

    it('should throw ValidationError when description exceeds 1000 characters', () => {
      const props = createValidProps({ description: 'a'.repeat(1001) });
      
      expect(() => new Incident(props)).toThrow(ValidationError);
    });

    /**
     * Test: Creator is required
     * AC: Responsible user (the creator)
     */
    it('should throw ValidationError when createdBy is empty', () => {
      const props = createValidProps({ createdBy: '' });
      
      expect(() => new Incident(props)).toThrow(ValidationError);
    });
  });

  describe('Temporal Validation', () => {
    /**
     * Test: Start time is required
     * AC: Start and end timestamps
     */
    it('should throw ValidationError when startTime is invalid', () => {
      const props = createValidProps({ startTime: 'invalid' as any });
      
      expect(() => new Incident(props)).toThrow(ValidationError);
    });

    /**
     * Test: End time must be after start time
     */
    it('should throw ValidationError when endTime is before startTime', () => {
      const props = createValidProps({
        startTime: new Date('2025-12-30T15:00:00Z'),
        endTime: new Date('2025-12-30T10:00:00Z')
      });
      
      expect(() => new Incident(props)).toThrow(ValidationError);
    });
  });

  describe('VVE ID Format Validation', () => {
    /**
     * Test: VVE IDs must follow correct format
     */
    it('should throw ValidationError for invalid VVE ID format', () => {
      const props = createValidProps({
        vveAssociationType: VveAssociationType.SPECIFIC,
        affectedVveIds: ['INVALID_ID']
      });
      
      expect(() => new Incident(props)).toThrow(ValidationError);
    });

    it('should accept valid VVE ID format', () => {
      const props = createValidProps({
        vveAssociationType: VveAssociationType.SPECIFIC,
        affectedVveIds: ['VVE0000001', 'VVE0000002', 'VVE9999999']
      });
      
      const incident = new Incident(props);
      
      expect(incident.getAffectedVveIds()).toHaveLength(3);
    });
  });

  describe('Resolve Incident', () => {
    /**
     * Test: Resolving incident sets end time and computes duration
     * AC: When resolved (end time set), duration must be computed automatically
     */
    it('should compute duration when resolved', () => {
      const props = createValidProps({
        startTime: new Date('2025-12-30T10:00:00Z')
      });
      const incident = new Incident(props);
      const endTime = new Date('2025-12-30T12:30:00Z'); // 2.5 hours later
      
      incident.resolve(endTime);
      
      expect(incident.getEndTime()).toEqual(endTime);
      expect(incident.getDurationMinutes()).toBe(150); // 2.5 hours = 150 minutes
      expect(incident.getStatus()).toBe(IncidentStatus.RESOLVED);
      expect(incident.isActive()).toBe(false);
    });

    it('should throw ValidationError when resolving already resolved incident', () => {
      const props = createValidProps({
        startTime: new Date('2025-12-30T10:00:00Z'),
        endTime: new Date('2025-12-30T12:00:00Z')
      });
      const incident = new Incident(props);
      
      expect(() => incident.resolve(new Date('2025-12-30T14:00:00Z'))).toThrow(ValidationError);
    });

    it('should throw ValidationError when end time is before start time', () => {
      const props = createValidProps({
        startTime: new Date('2025-12-30T10:00:00Z')
      });
      const incident = new Incident(props);
      
      expect(() => incident.resolve(new Date('2025-12-30T08:00:00Z'))).toThrow(ValidationError);
    });
  });

  describe('Associate and Detach VVEs', () => {
    /**
     * Test: Associate VVE with incident
     * AC: Quickly associating or detaching affected VVEs
     */
    it('should associate VVE with incident', () => {
      const props = createValidProps();
      const incident = new Incident(props);
      
      incident.associateVve('VVE0000001');
      
      expect(incident.getAffectedVveIds()).toContain('VVE0000001');
      expect(incident.getVveAssociationType()).toBe(VveAssociationType.SPECIFIC);
    });

    it('should throw ValidationError when associating duplicate VVE', () => {
      const props = createValidProps({ affectedVveIds: ['VVE0000001'] });
      const incident = new Incident(props);
      
      expect(() => incident.associateVve('VVE0000001')).toThrow(ValidationError);
    });

    it('should throw ValidationError when associating invalid VVE ID', () => {
      const props = createValidProps();
      const incident = new Incident(props);
      
      expect(() => incident.associateVve('INVALID')).toThrow(ValidationError);
    });

    /**
     * Test: Detach VVE from incident
     */
    it('should detach VVE from incident', () => {
      const props = createValidProps({ affectedVveIds: ['VVE0000001', 'VVE0000002'] });
      const incident = new Incident(props);
      
      incident.detachVve('VVE0000001');
      
      expect(incident.getAffectedVveIds()).not.toContain('VVE0000001');
      expect(incident.getAffectedVveIds()).toContain('VVE0000002');
    });

    it('should throw ValidationError when detaching non-associated VVE', () => {
      const props = createValidProps({ affectedVveIds: ['VVE0000001'] });
      const incident = new Incident(props);
      
      expect(() => incident.detachVve('VVE0000002')).toThrow(ValidationError);
    });
  });

  describe('Add Notes', () => {
    /**
     * Test: Add note to incident
     */
    it('should add note to incident', () => {
      const props = createValidProps();
      const incident = new Incident(props);
      
      incident.addNote('Investigation started', 'supervisor@port.com');
      
      const notes = incident.getNotes();
      expect(notes).toHaveLength(1);
      expect(notes[0].text).toBe('Investigation started');
      expect(notes[0].addedBy).toBe('supervisor@port.com');
    });

    it('should throw ValidationError when note text is empty', () => {
      const props = createValidProps();
      const incident = new Incident(props);
      
      expect(() => incident.addNote('', 'user@test.com')).toThrow(ValidationError);
    });

    it('should throw ValidationError when note author is empty', () => {
      const props = createValidProps();
      const incident = new Incident(props);
      
      expect(() => incident.addNote('Some note', '')).toThrow(ValidationError);
    });
  });

  describe('Update Methods', () => {
    /**
     * Test: Update severity
     */
    it('should update severity', () => {
      const props = createValidProps({ severity: Severity.MINOR });
      const incident = new Incident(props);
      
      incident.updateSeverity(Severity.CRITICAL);
      
      expect(incident.getSeverity()).toBe(Severity.CRITICAL);
    });

    /**
     * Test: Update status
     */
    it('should update status', () => {
      const props = createValidProps();
      const incident = new Incident(props);
      
      incident.updateStatus(IncidentStatus.IN_PROGRESS);
      
      expect(incident.getStatus()).toBe(IncidentStatus.IN_PROGRESS);
    });

    /**
     * Test: Update description
     */
    it('should update description', () => {
      const props = createValidProps();
      const incident = new Incident(props);
      
      incident.updateDescription('Updated description');
      
      expect(incident.getDescription()).toBe('Updated description');
    });

    /**
     * Test: Update incident type
     */
    it('should update incident type ID', () => {
      const props = createValidProps();
      const incident = new Incident(props);
      
      incident.updateIncidentTypeId('T-INC002');
      
      expect(incident.getIncidentTypeId()).toBe('T-INC002');
    });
  });

  describe('Status Enum Values', () => {
    /**
     * Test: IncidentStatus enum should have expected values
     */
    it('should have valid IncidentStatus enum values', () => {
      expect(IncidentStatus.OPEN).toBe('OPEN');
      expect(IncidentStatus.IN_PROGRESS).toBe('IN_PROGRESS');
      expect(IncidentStatus.RESOLVED).toBe('RESOLVED');
      expect(IncidentStatus.CLOSED).toBe('CLOSED');
    });
  });

  describe('Getters - Immutability', () => {
    /**
     * Test: Getters should return copies to ensure immutability
     */
    it('should return copy of startTime', () => {
      const props = createValidProps();
      const incident = new Incident(props);
      
      const time1 = incident.getStartTime();
      const time2 = incident.getStartTime();
      
      expect(time1).not.toBe(time2);
      expect(time1.getTime()).toBe(time2.getTime());
    });

    it('should return copy of affectedVveIds array', () => {
      const props = createValidProps({ affectedVveIds: ['VVE0000001'] });
      const incident = new Incident(props);
      
      const ids1 = incident.getAffectedVveIds();
      const ids2 = incident.getAffectedVveIds();
      
      expect(ids1).not.toBe(ids2);
      expect(ids1).toEqual(ids2);
    });

    it('should return copy of notes array', () => {
      const props = createValidProps();
      const incident = new Incident(props);
      incident.addNote('Test note', 'user@test.com');
      
      const notes1 = incident.getNotes();
      const notes2 = incident.getNotes();
      
      expect(notes1).not.toBe(notes2);
    });
  });
});
