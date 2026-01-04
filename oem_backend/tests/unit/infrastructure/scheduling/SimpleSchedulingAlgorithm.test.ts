
import { SimpleSchedulingAlgorithm } from '../../../../src/infrastructure/scheduling/SimpleSchedulingAlgorithm';
import { VesselVisitNotification, CargoOperation } from '../../../../src/domain/entities/VesselVisitNotification';
import { AvailableResource } from '../../../../src/domain/services/ISchedulingAlgorithm';

jest.mock('uuid', () => ({
    v4: jest.fn(() => 'test-uuid-1234')
}));

describe('SimpleSchedulingAlgorithm', () => {
    let algorithm: SimpleSchedulingAlgorithm;

    beforeEach(() => {
        algorithm = new SimpleSchedulingAlgorithm();
    });

    const createVvn = (id: string, arrival: string, ops: CargoOperation[]): VesselVisitNotification => {
        return {
            getId: () => id,
            getVesselId: () => `VESSEL-${id}`,
            getEstimatedArrival: () => new Date(arrival),
            getCargoOperations: () => ops,
            // Mock other methods as they are not used by Simple algorithm mostly
            getVesselName: () => 'Test Vessel',
            getEstimatedDeparture: () => new Date()
        } as unknown as VesselVisitNotification;
    };

    const createResource = (id: string, type: 'CRANE' | 'WORKER_TEAM', from: string, to: string): AvailableResource => ({
        id,
        type,
        name: id,
        capacity: 1,
        availableFrom: new Date(from),
        availableTo: new Date(to)
    });

    it('should return empty result for empty input', async () => {
        const result = await algorithm.schedule([], []);
        expect(result.plannedOperations).toHaveLength(0);
        expect(result.warnings.length).toBeGreaterThan(0);
    });

    it('should schedule single VVN with available resources', async () => {
        const ops: CargoOperation[] = [{
            operationId: 'OP1',
            cargoType: 'CONTAINER',
            quantity: 100,
            estimatedDuration: 3600, // 1 hour
            operationType: 'UNLOAD' as any // Use string or enum if available, casting for mock
        }];

        const vvn = createVvn('VVN1', '2024-01-01T10:00:00Z', ops);

        const resources = [
            createResource('CRANE-1', 'CRANE', '2024-01-01T08:00:00Z', '2024-01-01T20:00:00Z'),
            createResource('TEAM-1', 'WORKER_TEAM', '2024-01-01T08:00:00Z', '2024-01-01T20:00:00Z')
        ];

        const result = await algorithm.schedule([vvn], resources);

        expect(result.plannedOperations).toHaveLength(1);
        expect(result.resourceAssignments.length).toBeGreaterThan(0);
        expect(result.unscheduledVvns).toHaveLength(0);

        const op = result.plannedOperations[0];
        expect(op.estimatedDuration).toBe(3600);
        expect(op.scheduledStart.toISOString()).toBe('2024-01-01T10:00:00.000Z');
        expect(op.scheduledEnd.toISOString()).toBe('2024-01-01T11:00:00.000Z');
    });

    it('should sort VVNs by arrival time (FIFO)', async () => {
        const ops: CargoOperation[] = [{
            operationId: 'OP',
            cargoType: 'C',
            quantity: 10,
            estimatedDuration: 60,
            operationType: 'LOAD' as any
        }];

        const vvn1 = createVvn('VVN1', '2024-01-01T12:00:00Z', ops); // Later
        const vvn2 = createVvn('VVN2', '2024-01-01T10:00:00Z', ops); // Earlier

        // Pass in wrong order
        const result = await algorithm.schedule([vvn1, vvn2], []);

        // Although they fail scheduling (no resources), the logic processes them. 
        // We can check if unscheduled list maintains order or if we can spy.
        // Actually, without resources, they fail.

        // Let's provide resources
        const resources = [
            createResource('C1', 'CRANE', '2024-01-01T00:00:00Z', '2024-01-02T00:00:00Z'),
            createResource('T1', 'WORKER_TEAM', '2024-01-01T00:00:00Z', '2024-01-02T00:00:00Z')
        ];

        const res = await algorithm.schedule([vvn1, vvn2], resources);

        // VVN2 (10:00) should be scheduled first
        expect(res.plannedOperations[0].operationId).toContain('VVN2');
        expect(res.plannedOperations[1].operationId).toContain('VVN1');
    });

    it('should handle resource shortage gracefully', async () => {
        const ops: CargoOperation[] = [{
            operationId: 'OP',
            cargoType: 'C',
            quantity: 10,
            estimatedDuration: 60,
            operationType: 'LOAD' as any
        }];
        const vvn = createVvn('VVN1', '2024-01-01T10:00:00Z', ops);

        // No resources
        const result = await algorithm.schedule([vvn], []);

        // Should create operation plan but without assignments? 
        // Based on implementation: assignResources loops required resources. If not found, it just doesn't add assignment.
        // The implementation doesn't throw if resource missing, just empty assignments.
        // But warnings might verify.

        expect(result.plannedOperations).toHaveLength(1);
        expect(result.resourceAssignments).toHaveLength(0);
        // Note: Simple algorithm implementation seems to create planned op even if no resources assigned found.
    });

    it('should respect resource availability windows', async () => {
        const ops: CargoOperation[] = [{
            operationId: 'OP',
            cargoType: 'C',
            quantity: 10,
            estimatedDuration: 3600,
            operationType: 'LOAD' as any
        }];
        const vvn = createVvn('VVN1', '2024-01-01T10:00:00Z', ops);

        // Resource available ONLY 12:00-14:00. VVN arrives 10:00.
        // Simple algorithm schedules at arrival time (10:00).
        // It checks isResourceAvailable(10:00, 11:00).
        // Should fail assignment.

        const resources = [
            createResource('C1', 'CRANE', '2024-01-01T12:00:00Z', '2024-01-01T14:00:00Z')
        ];

        const result = await algorithm.schedule([vvn], resources);

        expect(result.resourceAssignments).toHaveLength(0);
    });
});
