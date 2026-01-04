/**
 * Testes Funcionais de Caixa Opaca com SUT = Classe
 * User Story 4.1.3: Search and List Operation Plans - Domain Entity Tests
 * 
 * Testa a classe OperationPlan isoladamente (métodos getOperationsByType, 
 * getOperationsByStatus, getOperationsSorted, etc.)
 * 
 * Focus: Search-related domain methods
 */

import { OperationPlan, OperationType, OperationStatus, Operation, VesselInfo, PlanMetadata } from '../../../../src/domain/entities/OperationPlan';
import { OperationPlanId } from '../../../../src/domain/value-objects/OperationPlanId';

describe('OperationPlan Domain Entity - Search Support (US 4.1.3)', () => {
    // Helper to create valid plan metadata
    const createMetadata = (): PlanMetadata => ({
        author: 'test@example.com',
        authorId: 'test-user-id',
        authorEmail: 'test@example.com',
        algorithmUsed: 'OPTIMAL',
        creationDate: new Date()
    });

    // Helper to create valid vesselInfo
    const createVesselInfo = (name = 'MAERSK SEALAND', imo = 'IMO1234567', dock = 'DCK0000001'): VesselInfo => ({
        imo,
        name,
        assignedDock: dock
    });

    // Helper to create valid operation
    const createOperation = (seq: number, type = OperationType.LOADING, status = OperationStatus.TO_START_NO_DELAY): Operation => ({
        type,
        containerIso: `ISO22G${seq}`,
        sequenceNumber: seq,
        startTime: new Date('2025-12-30T08:00:00Z'),
        endTime: new Date('2025-12-30T10:00:00Z'),
        status
    });

    // Helper to create valid OperationPlan
    const createPlan = (ops: Operation[], vesselInfo?: VesselInfo): OperationPlan => {
        return new OperationPlan({
            id: new OperationPlanId('OPL0000001'),
            notificationId: 'VNF0000001',
            vesselInfo: vesselInfo || createVesselInfo(),
            operations: ops,
            metadata: createMetadata()
        });
    };

    describe('VesselInfo for Search/Filtering (AC-1)', () => {
        it('should store and retrieve vessel IMO', () => {
            const plan = createPlan([createOperation(1)], createVesselInfo('TEST VESSEL', 'IMO9999999'));

            const vesselInfo = plan.getVesselInfo();

            expect(vesselInfo).toBeDefined();
            expect(vesselInfo?.imo).toBe('IMO9999999');
        });

        it('should store and retrieve vessel name', () => {
            const plan = createPlan([createOperation(1)], createVesselInfo('MAERSK CONTAINER'));

            const vesselInfo = plan.getVesselInfo();

            expect(vesselInfo?.name).toBe('MAERSK CONTAINER');
        });

        it('should store and retrieve assigned dock', () => {
            const plan = createPlan([createOperation(1)], createVesselInfo('VESSEL', 'IMO1111111', 'DCK0000099'));

            const vesselInfo = plan.getVesselInfo();

            expect(vesselInfo?.assignedDock).toBe('DCK0000099');
        });

        it('should allow plan without vesselInfo (backward compatibility)', () => {
            const plan = new OperationPlan({
                id: new OperationPlanId('OPL0000002'),
                notificationId: 'VNF0000002',
                operations: [createOperation(1)],
                metadata: createMetadata()
            });

            expect(plan.getVesselInfo()).toBeUndefined();
        });
    });

    describe('getOperationsSorted - For Display (AC-2)', () => {
        it('should return operations sorted by sequence number', () => {
            const plan = createPlan([
                createOperation(3),
                createOperation(1),
                createOperation(2)
            ]);

            const sorted = plan.getOperationsSorted();

            expect(sorted[0].sequenceNumber).toBe(1);
            expect(sorted[1].sequenceNumber).toBe(2);
            expect(sorted[2].sequenceNumber).toBe(3);
        });

        it('should not modify original operations array', () => {
            const plan = createPlan([createOperation(2), createOperation(1)]);

            plan.getOperationsSorted();
            const ops = plan.getOperations();

            expect(ops[0].sequenceNumber).toBe(2); // Original order preserved
        });
    });

    describe('getOperationsByType - Filtering Support (AC-2)', () => {
        it('should filter operations by LOADING type', () => {
            const plan = createPlan([
                createOperation(1, OperationType.LOADING),
                createOperation(2, OperationType.UNLOADING),
                createOperation(3, OperationType.LOADING)
            ]);

            const loadingOps = plan.getOperationsByType(OperationType.LOADING);

            expect(loadingOps).toHaveLength(2);
            expect(loadingOps.every(op => op.type === OperationType.LOADING)).toBe(true);
        });

        it('should filter operations by UNLOADING type', () => {
            const plan = createPlan([
                createOperation(1, OperationType.LOADING),
                createOperation(2, OperationType.UNLOADING)
            ]);

            const unloadingOps = plan.getOperationsByType(OperationType.UNLOADING);

            expect(unloadingOps).toHaveLength(1);
            expect(unloadingOps[0].type).toBe(OperationType.UNLOADING);
        });

        it('should return empty array when no operations match type', () => {
            const plan = createPlan([createOperation(1, OperationType.LOADING)]);

            const unloadingOps = plan.getOperationsByType(OperationType.UNLOADING);

            expect(unloadingOps).toHaveLength(0);
        });
    });

    describe('getOperationsByStatus - Filtering Support (AC-2)', () => {
        it('should filter operations by TO_START_NO_DELAY status', () => {
            const plan = createPlan([
                createOperation(1, OperationType.LOADING, OperationStatus.TO_START_NO_DELAY),
                createOperation(2, OperationType.LOADING, OperationStatus.STARTED),
                createOperation(3, OperationType.LOADING, OperationStatus.TO_START_NO_DELAY)
            ]);

            const toStartOps = plan.getOperationsByStatus(OperationStatus.TO_START_NO_DELAY);

            expect(toStartOps).toHaveLength(2);
        });

        it('should filter operations by COMPLETE status', () => {
            const plan = createPlan([
                createOperation(1, OperationType.LOADING, OperationStatus.COMPLETE),
                createOperation(2, OperationType.LOADING, OperationStatus.STARTED)
            ]);

            const completeOps = plan.getOperationsByStatus(OperationStatus.COMPLETE);

            expect(completeOps).toHaveLength(1);
            expect(completeOps[0].status).toBe(OperationStatus.COMPLETE);
        });
    });

    describe('isComplete - Status Check (AC-2)', () => {
        it('should return true when all operations are complete', () => {
            const plan = createPlan([
                createOperation(1, OperationType.LOADING, OperationStatus.COMPLETE),
                createOperation(2, OperationType.LOADING, OperationStatus.COMPLETE)
            ]);

            expect(plan.isComplete()).toBe(true);
        });

        it('should return false when some operations are not complete', () => {
            const plan = createPlan([
                createOperation(1, OperationType.LOADING, OperationStatus.COMPLETE),
                createOperation(2, OperationType.LOADING, OperationStatus.STARTED)
            ]);

            expect(plan.isComplete()).toBe(false);
        });
    });

    describe('Operation Count and Iteration', () => {
        it('should return correct operation count', () => {
            const plan = createPlan([
                createOperation(1),
                createOperation(2),
                createOperation(3)
            ]);

            expect(plan.getOperationCount()).toBe(3);
        });

        it('should get operation by sequence number', () => {
            const plan = createPlan([createOperation(1), createOperation(2)]);

            const op = plan.getOperationBySequence(2);

            expect(op).toBeDefined();
            expect(op?.sequenceNumber).toBe(2);
        });

        it('should return undefined for non-existent sequence', () => {
            const plan = createPlan([createOperation(1)]);

            const op = plan.getOperationBySequence(99);

            expect(op).toBeUndefined();
        });
    });

    describe('Time Information for Display (AC-2)', () => {
        it('should store and retrieve operation start time', () => {
            const startTime = new Date('2025-12-30T08:00:00Z');
            const op = createOperation(1);
            op.startTime = startTime;

            const plan = createPlan([op]);
            const retrieved = plan.getOperations()[0];

            expect(retrieved.startTime).toEqual(startTime);
        });

        it('should store and retrieve operation end time', () => {
            const endTime = new Date('2025-12-30T10:00:00Z');
            const op = createOperation(1);
            op.endTime = endTime;

            const plan = createPlan([op]);
            const retrieved = plan.getOperations()[0];

            expect(retrieved.endTime).toEqual(endTime);
        });
    });

    describe('Assigned Resources for Display (AC-2)', () => {
        it('should store and retrieve assigned crane', () => {
            const op = createOperation(1);
            op.assignedCrane = 'CRN0000001';

            const plan = createPlan([op]);
            const retrieved = plan.getOperations()[0];

            expect(retrieved.assignedCrane).toBe('CRN0000001');
        });

        it('should store and retrieve assigned staff', () => {
            const op = createOperation(1);
            op.assignedStaff = ['STF001', 'STF002'];

            const plan = createPlan([op]);
            const retrieved = plan.getOperations()[0];

            expect(retrieved.assignedStaff).toEqual(['STF001', 'STF002']);
        });
    });
});
