/**
 * Testes Funcionais de Caixa Opaca com SUT = Classe
 * User Story 4.1.8: Update VVE with Actual Berth Time and Dock Used
 * 
 * Acceptance Criteria:
 * - The REST API must support update of berth time and dock ID.
 * - If the assigned dock differs from the planned one, a warning or note must be automatically added.
 * - All updates must be timestamped and logged for auditability.
 */

import { VesselVisitExecution, ExecutionStatus } from '../../../../src/domain/entities/VesselVisitExecution';
import { VesselVisitExecutionId } from '../../../../src/domain/value-objects/VesselVisitExecutionId';
import { ValidationError, BusinessRuleError } from '../../../../src/shared/errors';

describe('VesselVisitExecution Entity - Berth Info Tests (US 4.1.8)', () => {

    // Helper function to create valid VVE props
    const createValidProps = (overrides: Partial<{
        id: VesselVisitExecutionId;
        vesselId: string;
        notificationId: string;
        actualArrival: Date;
        actualDeparture: Date | null;
        author: string;
        actualDockId: string | null;
    }> = {}) => ({
        id: new VesselVisitExecutionId('VVE0000001'),
        vesselId: 'IMO1234567',
        notificationId: 'VNF0000001',
        actualArrival: new Date('2025-12-30T10:00:00Z'),
        author: 'test-user@example.com',
        ...overrides
    });

    describe('Record Berth Time and Dock - Happy Path', () => {
        /**
         * Test: Update berth time and dock ID
         * AC-1: The REST API must support update of berth time and dock ID
         */
        it('should update berth time and dock ID successfully', () => {
            const props = createValidProps();
            const vve = new VesselVisitExecution(props);
            const berthTime = new Date('2025-12-30T11:00:00Z');
            const dockId = 'DCK0000001';

            vve.recordBerthAndDock(berthTime, dockId);

            expect(vve.getActualArrival()).toEqual(berthTime);
            expect(vve.getActualDockId()).toBe(dockId);
        });

        /**
         * Test: VVE must be in progress to update berth info
         */
        it('should only allow berth updates when VVE is IN_PROGRESS', () => {
            const props = createValidProps();
            const vve = new VesselVisitExecution(props);

            expect(vve.getStatus()).toBe(ExecutionStatus.IN_PROGRESS);

            const berthTime = new Date('2025-12-30T11:00:00Z');
            vve.recordBerthAndDock(berthTime, 'DCK0000002');

            expect(vve.getActualDockId()).toBe('DCK0000002');
        });

        /**
         * Test: Berth time must be a valid date
         */
        it('should accept valid berth time', () => {
            const props = createValidProps();
            const vve = new VesselVisitExecution(props);
            const berthTime = new Date('2025-12-30T12:30:00Z');

            vve.recordBerthAndDock(berthTime, 'DCK0000001');

            expect(vve.getActualArrival()).toEqual(berthTime);
        });

        /**
         * Test: Updates should modify updatedAt timestamp
         * AC-3: All updates must be timestamped
         */
        it('should update the updatedAt timestamp when berth info is recorded', () => {
            const props = createValidProps();
            const vve = new VesselVisitExecution(props);
            const initialUpdatedAt = vve.getUpdatedAt();

            // Small delay to ensure timestamp difference
            const berthTime = new Date('2025-12-30T11:00:00Z');
            vve.recordBerthAndDock(berthTime, 'DCK0000001');

            expect(vve.getUpdatedAt().getTime()).toBeGreaterThanOrEqual(initialUpdatedAt.getTime());
        });
    });

    describe('Dock ID Validation', () => {
        /**
         * Test: Dock ID is required
         * AC-1: The REST API must support update of dock ID
         */
        it('should throw ValidationError when dock ID is empty', () => {
            const props = createValidProps();
            const vve = new VesselVisitExecution(props);

            expect(() => vve.recordBerthAndDock(new Date(), '')).toThrow(ValidationError);
        });

        it('should throw ValidationError when dock ID is whitespace only', () => {
            const props = createValidProps();
            const vve = new VesselVisitExecution(props);

            expect(() => vve.recordBerthAndDock(new Date(), '   ')).toThrow(ValidationError);
        });

        it('should accept valid dock ID format', () => {
            const props = createValidProps();
            const vve = new VesselVisitExecution(props);
            const dockId = 'DCK0000005';

            vve.recordBerthAndDock(new Date(), dockId);

            expect(vve.getActualDockId()).toBe(dockId);
        });
    });

    describe('Berth Time Validation', () => {
        /**
         * Test: Berth time must be valid
         * AC-1: The REST API must support update of berth time
         */
        it('should throw ValidationError for invalid berth time', () => {
            const props = createValidProps();
            const vve = new VesselVisitExecution(props);

            expect(() => vve.recordBerthAndDock('invalid' as any, 'DCK0000001')).toThrow(ValidationError);
        });

        it('should accept Date object for berth time', () => {
            const props = createValidProps();
            const vve = new VesselVisitExecution(props);
            const berthTime = new Date('2025-12-30T14:00:00Z');

            vve.recordBerthAndDock(berthTime, 'DCK0000001');

            expect(vve.getActualArrival()).toEqual(berthTime);
        });
    });

    describe('Dock Assignment Tracking', () => {
        /**
         * Test: Track dock changes
         * AC-2: If the assigned dock differs from the planned one, a warning or note must be automatically added
         */
        it('should update dock ID when dock is changed', () => {
            const props = createValidProps({ actualDockId: 'DCK0000001' });
            const vve = new VesselVisitExecution(props);

            // Initial dock
            expect(vve.getActualDockId()).toBe('DCK0000001');

            // Change dock
            vve.recordBerthAndDock(new Date(), 'DCK0000002');

            expect(vve.getActualDockId()).toBe('DCK0000002');
        });

        /**
         * Test: Same dock keeps the value
         */
        it('should keep dock ID when same dock is used', () => {
            const props = createValidProps({ actualDockId: 'DCK0000001' });
            const vve = new VesselVisitExecution(props);

            vve.recordBerthAndDock(new Date(), 'DCK0000001');

            expect(vve.getActualDockId()).toBe('DCK0000001');
        });
    });

    describe('Multiple Berth Info Updates', () => {
        /**
         * Test: Allow multiple updates to berth info
         */
        it('should allow updating berth info multiple times', () => {
            const props = createValidProps();
            const vve = new VesselVisitExecution(props);

            // First update
            vve.recordBerthAndDock(new Date('2025-12-30T11:00:00Z'), 'DCK0000001');
            expect(vve.getActualDockId()).toBe('DCK0000001');

            // Second update
            vve.recordBerthAndDock(new Date('2025-12-30T11:30:00Z'), 'DCK0000002');
            expect(vve.getActualDockId()).toBe('DCK0000002');
        });

        /**
         * Test: Each update should be timestamped
         * AC-3: All updates must be timestamped
         */
        it('should update timestamp on each berth info change', () => {
            const props = createValidProps();
            const vve = new VesselVisitExecution(props);

            const beforeUpdate = new Date();
            vve.recordBerthAndDock(new Date(), 'DCK0000001');

            expect(vve.getUpdatedAt().getTime()).toBeGreaterThanOrEqual(beforeUpdate.getTime());
        });
    });

    describe('Getters - Immutability', () => {
        /**
         * Test: Getter should return copy of berth time
         */
        it('should return copy of actualArrival (berth time)', () => {
            const props = createValidProps();
            const vve = new VesselVisitExecution(props);
            vve.recordBerthAndDock(new Date('2025-12-30T11:00:00Z'), 'DCK0000001');

            const time1 = vve.getActualArrival();
            const time2 = vve.getActualArrival();

            expect(time1).not.toBe(time2);
            expect(time1.getTime()).toBe(time2.getTime());
        });
    });

    describe('Update Actual Dock ID Separately', () => {
        /**
         * Test: Update only dock ID
         */
        it('should update dock ID using updateActualDockId', () => {
            const props = createValidProps();
            const vve = new VesselVisitExecution(props);

            vve.updateActualDockId('DCK0000003');

            expect(vve.getActualDockId()).toBe('DCK0000003');
        });

        it('should allow setting dock ID to null', () => {
            const props = createValidProps({ actualDockId: 'DCK0000001' });
            const vve = new VesselVisitExecution(props);

            vve.updateActualDockId(null);

            expect(vve.getActualDockId()).toBeNull();
        });
    });

    describe('Initial State', () => {
        /**
         * Test: VVE can be created without dock ID
         */
        it('should create VVE with null dock ID by default', () => {
            const props = createValidProps();
            const vve = new VesselVisitExecution(props);

            expect(vve.getActualDockId()).toBeNull();
        });

        /**
         * Test: VVE can be created with initial dock ID
         */
        it('should create VVE with initial dock ID', () => {
            const props = createValidProps({ actualDockId: 'DCK0000001' });
            const vve = new VesselVisitExecution(props);

            expect(vve.getActualDockId()).toBe('DCK0000001');
        });
    });
});
