/**
 * Testes Funcionais de Caixa Opaca com SUT = Classe
 * User Story 4.1.7: Create VVE when vessel arrives at port
 * 
 * Acceptance Criteria:
 * - Recorded fields must include vessel identifier, actual arrival time, and creator user ID
 * - An automatic VVE identifier must be assigned, whose pattern is like VVN IDs
 * - Once created, the VVE must be marked as "In Progress"
 */

import { VesselVisitExecution, ExecutionStatus } from '../../../../src/domain/entities/VesselVisitExecution';
import { VesselVisitExecutionId } from '../../../../src/domain/value-objects/VesselVisitExecutionId';
import { ValidationError, BusinessRuleError } from '../../../../src/shared/errors';

describe('VesselVisitExecution Entity - Domain Tests (US 4.1.7)', () => {

  // Helper function to create valid VVE props
  const createValidProps = (overrides: Partial<{
    id: VesselVisitExecutionId;
    vesselId: string;
    notificationId: string;
    actualArrival: Date;
    actualDeparture: Date | null;
    author: string;
  }> = {}) => ({
    id: new VesselVisitExecutionId('VVE0000001'),
    vesselId: 'IMO1234567',
    notificationId: 'VNF0000001',
    actualArrival: new Date('2025-12-30T10:00:00Z'),
    author: 'test-user@example.com',
    ...overrides
  });

  describe('Constructor - Happy Path', () => {
    /**
     * Test: Successful creation with valid parameters
     * AC: Recorded fields must include vessel identifier, actual arrival time, and creator user ID
     */
    it('should create VVE with valid parameters', () => {
      const props = createValidProps();

      const vve = new VesselVisitExecution(props);

      expect(vve).toBeDefined();
      expect(vve.getId().getValue()).toBe('VVE0000001');
      expect(vve.getVesselId()).toBe('IMO1234567');
      expect(vve.getNotificationId()).toBe('VNF0000001');
      expect(vve.getActualArrival()).toEqual(new Date('2025-12-30T10:00:00Z'));
      expect(vve.getAuthor()).toBe('test-user@example.com');
    });

    /**
     * Test: Initial status should be IN_PROGRESS
     * AC: Once created, the VVE must be marked as "In Progress"
     */
    it('should set initial status to IN_PROGRESS', () => {
      const props = createValidProps();

      const vve = new VesselVisitExecution(props);

      expect(vve.getStatus()).toBe(ExecutionStatus.IN_PROGRESS);
    });

    /**
     * Test: CreatedAt and UpdatedAt should be set automatically
     */
    it('should set createdAt and updatedAt timestamps', () => {
      const beforeCreation = new Date();
      const props = createValidProps();

      const vve = new VesselVisitExecution(props);

      const afterCreation = new Date();
      expect(vve.getCreatedAt().getTime()).toBeGreaterThanOrEqual(beforeCreation.getTime());
      expect(vve.getCreatedAt().getTime()).toBeLessThanOrEqual(afterCreation.getTime());
      expect(vve.getUpdatedAt().getTime()).toBeGreaterThanOrEqual(beforeCreation.getTime());
    });

    /**
     * Test: Optional fields should have default values
     */
    it('should set default values for optional fields', () => {
      const props = createValidProps();

      const vve = new VesselVisitExecution(props);

      expect(vve.getOperationPlanId()).toBeNull();
      expect(vve.getActualDeparture()).toBeNull();
      expect(vve.getActualDockId()).toBeNull();
      expect(vve.getExecutedOperations()).toEqual([]);
    });
  });

  describe('VesselId Validation', () => {
    /**
     * Test: VesselId is required
     * AC: Recorded fields must include vessel identifier
     */
    it('should throw ValidationError when vesselId is empty', () => {
      const props = createValidProps({ vesselId: '' });

      expect(() => new VesselVisitExecution(props)).toThrow(ValidationError);
    });

    it('should throw ValidationError when vesselId is whitespace only', () => {
      const props = createValidProps({ vesselId: '   ' });

      expect(() => new VesselVisitExecution(props)).toThrow(ValidationError);
    });
  });

  describe('Author Validation', () => {
    /**
     * Test: Author (creator user ID) is required
     * AC: Recorded fields must include creator user ID
     */
    it('should throw ValidationError when author is empty', () => {
      const props = createValidProps({ author: '' });

      expect(() => new VesselVisitExecution(props)).toThrow(ValidationError);
    });

    it('should throw ValidationError when author is whitespace only', () => {
      const props = createValidProps({ author: '   ' });

      expect(() => new VesselVisitExecution(props)).toThrow(ValidationError);
    });
  });

  describe('ActualArrival Validation', () => {
    /**
     * Test: ActualArrival is required
     * AC: Recorded fields must include actual arrival time at the port
     */
    it('should accept valid Date object for actualArrival', () => {
      const arrivalTime = new Date('2025-12-30T08:30:00Z');
      const props = createValidProps({ actualArrival: arrivalTime });

      const vve = new VesselVisitExecution(props);

      expect(vve.getActualArrival()).toEqual(arrivalTime);
    });
  });

  describe('Temporal Consistency', () => {
    /**
     * Test: Arrival must be before departure
     */
    it('should throw BusinessRuleError when arrival is after departure', () => {
      const props = createValidProps({
        actualArrival: new Date('2025-12-30T15:00:00Z'),
        actualDeparture: new Date('2025-12-30T10:00:00Z') // Before arrival
      });

      expect(() => new VesselVisitExecution(props)).toThrow(BusinessRuleError);
    });

    it('should throw BusinessRuleError when arrival equals departure', () => {
      const sameTime = new Date('2025-12-30T10:00:00Z');
      const props = createValidProps({
        actualArrival: sameTime,
        actualDeparture: sameTime
      });

      expect(() => new VesselVisitExecution(props)).toThrow(BusinessRuleError);
    });

    it('should accept valid temporal order (arrival before departure)', () => {
      const props = createValidProps({
        actualArrival: new Date('2025-12-30T10:00:00Z'),
        actualDeparture: new Date('2025-12-30T18:00:00Z')
      });

      const vve = new VesselVisitExecution(props);

      expect(vve.getActualArrival().getTime()).toBeLessThan(vve.getActualDeparture()!.getTime());
    });
  });

  describe('Status Management', () => {
    /**
     * Test: Status enum values
     */
    it('should have valid ExecutionStatus enum values', () => {
      expect(ExecutionStatus.IN_PROGRESS).toBe('IN_PROGRESS');
      expect(ExecutionStatus.COMPLETED).toBe('COMPLETED');
      expect(ExecutionStatus.CANCELLED).toBe('CANCELLED');
    });

    /**
     * Test: Update status
     */
    it('should allow status update', () => {
      const props = createValidProps();
      const vve = new VesselVisitExecution(props);

      vve.updateStatus(ExecutionStatus.COMPLETED);

      expect(vve.getStatus()).toBe(ExecutionStatus.COMPLETED);
    });
  });

  describe('Record Arrival', () => {
    /**
     * Test: Record arrival time
     */
    it('should update arrival time', () => {
      const props = createValidProps();
      const vve = new VesselVisitExecution(props);
      const newArrival = new Date('2025-12-30T12:00:00Z');

      vve.recordArrival(newArrival);

      expect(vve.getActualArrival()).toEqual(newArrival);
    });

    it('should throw ValidationError for invalid arrival time', () => {
      const props = createValidProps();
      const vve = new VesselVisitExecution(props);

      expect(() => vve.recordArrival('invalid' as any)).toThrow(ValidationError);
    });
  });

  describe('Record Departure', () => {
    /**
     * Test: Record departure time and auto-complete status
     */
    it('should update departure time and set status to COMPLETED', () => {
      const props = createValidProps();
      const vve = new VesselVisitExecution(props);
      const departureTime = new Date('2025-12-30T18:00:00Z');

      vve.recordDeparture(departureTime);

      expect(vve.getActualDeparture()).toEqual(departureTime);
      expect(vve.getStatus()).toBe(ExecutionStatus.COMPLETED);
    });

    it('should throw ValidationError for invalid departure time', () => {
      const props = createValidProps();
      const vve = new VesselVisitExecution(props);

      expect(() => vve.recordDeparture('invalid' as any)).toThrow(ValidationError);
    });
  });

  describe('Record Berth and Dock', () => {
    /**
     * Test: Record berth time and dock ID
     */
    it('should update berth time and dock ID', () => {
      const props = createValidProps();
      const vve = new VesselVisitExecution(props);
      const berthTime = new Date('2025-12-30T11:00:00Z');
      const dockId = 'DCK0000001';

      vve.recordBerthAndDock(berthTime, dockId);

      expect(vve.getActualArrival()).toEqual(berthTime);
      expect(vve.getActualDockId()).toBe(dockId);
    });

    it('should throw ValidationError for empty dock ID', () => {
      const props = createValidProps();
      const vve = new VesselVisitExecution(props);

      expect(() => vve.recordBerthAndDock(new Date(), '')).toThrow(ValidationError);
    });
  });

  describe('Executed Operations', () => {
    /**
     * Test: Add executed operation
     */
    it('should add executed operation', () => {
      const props = createValidProps();
      const vve = new VesselVisitExecution(props);
      const operation = {
        operationId: 'OP001',
        cargoType: 'CONTAINER',
        quantity: 100,
        actualDuration: 3600,
        resourcesUsed: ['CRANE001'],
        actualStart: new Date('2025-12-30T11:00:00Z'),
        actualEnd: new Date('2025-12-30T12:00:00Z')
      };

      vve.addExecutedOperation(operation);

      expect(vve.getExecutedOperations()).toHaveLength(1);
      expect(vve.getExecutedOperations()[0].operationId).toBe('OP001');
    });

    /**
     * Test: Clear executed operations
     */
    it('should clear all executed operations', () => {
      const props = createValidProps();
      const vve = new VesselVisitExecution(props);
      const operation = {
        operationId: 'OP001',
        cargoType: 'CONTAINER',
        quantity: 100,
        actualDuration: 3600,
        resourcesUsed: ['CRANE001'],
        actualStart: new Date('2025-12-30T11:00:00Z'),
        actualEnd: new Date('2025-12-30T12:00:00Z')
      };
      vve.addExecutedOperation(operation);

      vve.clearExecutedOperations();

      expect(vve.getExecutedOperations()).toHaveLength(0);
    });
  });

  describe('Getters - Immutability', () => {
    /**
     * Test: Getters should return copies to ensure immutability
     */
    it('should return copy of actualArrival', () => {
      const props = createValidProps();
      const vve = new VesselVisitExecution(props);

      const arrival1 = vve.getActualArrival();
      const arrival2 = vve.getActualArrival();

      expect(arrival1).not.toBe(arrival2);
      expect(arrival1.getTime()).toBe(arrival2.getTime());
    });

    it('should return copy of executedOperations array', () => {
      const props = createValidProps();
      const vve = new VesselVisitExecution(props);

      const ops1 = vve.getExecutedOperations();
      const ops2 = vve.getExecutedOperations();

      expect(ops1).not.toBe(ops2);
    });
  });

  describe('Executed Operations Management (US 4.1.9)', () => {
    const createOperation = (id: string, overrides: Partial<any> = {}) => ({
      operationId: id,
      cargoType: 'CONTAINER',
      quantity: 10,
      actualDuration: 3600,
      resourcesUsed: ['CRANE-01'],
      actualStart: new Date('2025-12-30T10:00:00Z'),
      actualEnd: new Date('2025-12-30T11:00:00Z'),
      status: 'STARTED' as any,
      ...overrides
    });

    it('should add multiple executed operations via updateExecutedOperations', () => {
      const props = createValidProps();
      const vve = new VesselVisitExecution(props);
      const operations = [
        createOperation('OP-001'),
        createOperation('OP-002')
      ];

      vve.updateExecutedOperations(operations);

      expect(vve.getExecutedOperations()).toHaveLength(2);
      expect(vve.getExecutedOperations().map(op => op.operationId)).toEqual(['OP-001', 'OP-002']);
    });

    it('should update executed operation status', () => {
      const props = createValidProps();
      const vve = new VesselVisitExecution(props);
      vve.addExecutedOperation(createOperation('OP-001'));

      vve.updateExecutedOperationStatus('OP-001', 'COMPLETED' as any);

      const op = vve.getExecutedOperations().find(o => o.operationId === 'OP-001');
      expect(op?.status).toBe('COMPLETED');
    });

    it('should throw error when updating status of non-existent operation', () => {
      const props = createValidProps();
      const vve = new VesselVisitExecution(props);

      expect(() => {
        vve.updateExecutedOperationStatus('INVALID-ID', 'COMPLETED' as any);
      }).toThrow(BusinessRuleError);
    });

    it('should prevent critical changes to COMPLETED operations', () => {
      const props = createValidProps();
      const vve = new VesselVisitExecution(props);

      // Add a COMPLETED operation
      vve.addExecutedOperation(createOperation('OP-DONE', { status: 'COMPLETED' }));

      // Try to update it with different quantity
      const newOperations = [
        createOperation('OP-DONE', { status: 'COMPLETED', quantity: 999 })
      ];

      expect(() => {
        vve.updateExecutedOperations(newOperations);
      }).toThrow(BusinessRuleError);
    });

    it('should allow non-critical updates (if any allowed) or re-submitting same COMPLETED op', () => {
      const props = createValidProps();
      const vve = new VesselVisitExecution(props);

      const op = createOperation('OP-DONE', { status: 'COMPLETED' });
      vve.addExecutedOperation(op);

      // Re-submit exact same operation
      vve.updateExecutedOperations([op]);

      expect(vve.getExecutedOperations()).toHaveLength(1);
    });
  });
});
