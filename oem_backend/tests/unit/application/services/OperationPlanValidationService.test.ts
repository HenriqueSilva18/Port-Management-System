
import { OperationPlanValidationService, WARNING_CODES } from '../../../../src/application/services/OperationPlanValidationService';
import { ResourceAvailabilityClient } from '../../../../src/infrastructure/http/ResourceAvailabilityClient';
import { OperationDTO } from '../../../../src/application/dtos/OperationPlanDTO';

// Mock Logger
jest.mock('../../../../src/shared/logger/logger', () => ({
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn()
}));

// Mock ResourceAvailabilityClient
const mockResourceClient = {
    getPhysicalResources: jest.fn(),
    getStaffMembers: jest.fn()
} as unknown as jest.Mocked<ResourceAvailabilityClient>;

describe('OperationPlanValidationService', () => {
    let service: OperationPlanValidationService;

    beforeEach(() => {
        service = new OperationPlanValidationService(mockResourceClient);
        jest.clearAllMocks();
    });

    const createOp = (seq: number, start: string, end: string, crane?: string, staff?: string[]): OperationDTO => ({
        sequenceNumber: seq,
        containerIso: 'CONT001',
        type: 'LOADING',
        status: 'TO_START_NO_DELAY',
        startTime: start,
        endTime: end,
        assignedCrane: crane,
        assignedStaff: staff,
    });

    describe('validateOperations', () => {
        it('should handle empty operations list gracefully', async () => {
            mockResourceClient.getPhysicalResources.mockResolvedValue([]);
            mockResourceClient.getStaffMembers.mockResolvedValue([]);

            const warnings = await service.validateOperations([], 'token');
            expect(warnings).toHaveLength(0);
        });

        it('should skip availability validation if no resources fetched', async () => {
            // Simulate empty/failed fetch
            mockResourceClient.getPhysicalResources.mockResolvedValue([]);
            mockResourceClient.getStaffMembers.mockResolvedValue([]);

            const op = createOp(1, '2024-01-01T10:00:00Z', '2024-01-01T11:00:00Z', 'CRANE-01');
            const warnings = await service.validateOperations([op], 'token');

            // Should verify that availability logic was skipped (no warnings for missing crane)
            expect(warnings).toHaveLength(0);
        });

        it('should detect CRANE_UNAVAILABLE when crane not found', async () => {
            mockResourceClient.getPhysicalResources.mockResolvedValue([
                // Returns different crane
                { code: 'CRANE-02', status: 'OPERATIONAL', operationalWindows: [] } as any
            ]);
            mockResourceClient.getStaffMembers.mockResolvedValue([]);

            const op = createOp(1, '2024-01-01T10:00:00Z', '2024-01-01T11:00:00Z', 'CRANE-01');
            const warnings = await service.validateOperations([op]);

            expect(warnings).toHaveLength(1);
            expect(warnings[0].code).toBe(WARNING_CODES.CRANE_UNAVAILABLE);
            expect(warnings[0].message).toContain('not found');
        });

        it('should detect CRANE_UNAVAILABLE when crane not operational', async () => {
            mockResourceClient.getPhysicalResources.mockResolvedValue([
                { code: 'CRANE-01', status: 'MAINTENANCE', operationalWindows: [] } as any
            ]);
            mockResourceClient.getStaffMembers.mockResolvedValue([]);

            const op = createOp(1, '2024-01-01T10:00:00Z', '2024-01-01T11:00:00Z', 'CRANE-01');
            const warnings = await service.validateOperations([op]);

            expect(warnings).toHaveLength(1);
            expect(warnings[0].code).toBe(WARNING_CODES.CRANE_UNAVAILABLE);
            expect(warnings[0].message).toContain('not operational');
        });

        it('should detect CRANE_CONFLICT for overlapping operations on same crane', async () => {
            // Mock resources so availability check passes
            mockResourceClient.getPhysicalResources.mockResolvedValue([]); // Empty to skip availability checks

            const op1 = createOp(1, '2024-01-01T10:00:00Z', '2024-01-01T11:00:00Z', 'CRANE-01');
            const op2 = createOp(2, '2024-01-01T10:30:00Z', '2024-01-01T11:30:00Z', 'CRANE-01'); // Overlaps op1

            const warnings = await service.validateOperations([op1, op2]);

            // Conflict check runs even if resource fetch fails/empty (it's logic based on input)
            expect(warnings).toHaveLength(1);
            expect(warnings[0].code).toBe(WARNING_CODES.CRANE_CONFLICT);
            expect(warnings[0].message).toContain('overlapping operation(s)');
            expect(warnings[0].overlappingOperations).toBeDefined();
            expect(warnings[0].overlappingOperations?.length).toBeGreaterThan(0);
        });

        it('should detect STAFF_CONFLICT for overlapping operations on same staff', async () => {
            mockResourceClient.getPhysicalResources.mockResolvedValue([]);
            mockResourceClient.getStaffMembers.mockResolvedValue([]);

            const op1 = createOp(1, '2024-01-01T10:00:00Z', '2024-01-01T11:00:00Z', undefined, ['STAFF-01']);
            const op2 = createOp(2, '2024-01-01T10:30:00Z', '2024-01-01T11:30:00Z', undefined, ['STAFF-01']);

            const warnings = await service.validateOperations([op1, op2]);

            expect(warnings).toHaveLength(1);
            expect(warnings[0].code).toBe(WARNING_CODES.STAFF_CONFLICT);
            expect(warnings[0].resourceId).toBe('STAFF-01');
        });

        it('should not detect conflict for non-overlapping operations', async () => {
            mockResourceClient.getPhysicalResources.mockResolvedValue([]);

            const op1 = createOp(1, '2024-01-01T10:00:00Z', '2024-01-01T11:00:00Z', 'CRANE-01');
            const op2 = createOp(2, '2024-01-01T11:00:00Z', '2024-01-01T12:00:00Z', 'CRANE-01'); // Adjacent, not overlapping

            const warnings = await service.validateOperations([op1, op2]);
            expect(warnings).toHaveLength(0);
        });
    });

    describe('Operational Windows', () => {
        // We can access private methods via `any` casting or just test via public `validateOperations`
        // Testing via public API is preferred.

        it('should detect CRANE_UNAVAILABLE when outside operational windows', async () => {
            const windows = [
                { day: 'MONDAY', startTime: '08:00', endTime: '12:00' }
            ];
            // 2024-01-01 is a MONDAY

            mockResourceClient.getPhysicalResources.mockResolvedValue([
                { code: 'CRANE-01', status: 'OPERATIONAL', operationalWindows: windows } as any
            ]);
            mockResourceClient.getStaffMembers.mockResolvedValue([]);

            // Time 13:00-14:00 is outside 08:00-12:00
            const op = createOp(1, '2024-01-01T13:00:00Z', '2024-01-01T14:00:00Z', 'CRANE-01');
            const warnings = await service.validateOperations([op]);

            expect(warnings).toHaveLength(1);
            expect(warnings[0].code).toBe(WARNING_CODES.CRANE_UNAVAILABLE);
            expect(warnings[0].message).toContain('outside working hours');
        });

        it('should pass availability check when inside operational windows', async () => {
            const windows = [
                { day: 'MONDAY', startTime: '08:00', endTime: '12:00' }
            ];

            mockResourceClient.getPhysicalResources.mockResolvedValue([
                { code: 'CRANE-01', status: 'OPERATIONAL', operationalWindows: windows } as any
            ]);
            mockResourceClient.getStaffMembers.mockResolvedValue([]);

            // Time 09:00-10:00 is inside 08:00-12:00
            const op = createOp(1, '2024-01-01T09:00:00Z', '2024-01-01T10:00:00Z', 'CRANE-01');
            const warnings = await service.validateOperations([op]);

            expect(warnings).toHaveLength(0);
        });
    });
});
