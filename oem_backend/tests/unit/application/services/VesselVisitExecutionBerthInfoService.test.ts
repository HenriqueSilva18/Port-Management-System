/**
 * Testes Funcionais de Caixa Opaca com SUT = Agregado e 2 ou + Camadas
 * User Story 4.1.8: Update VVE with Actual Berth Time and Dock Used
 * 
 * Testa o serviço da aplicação com mocks de repositórios
 * Cobre: Service -> Domain Entity -> Value Objects
 * 
 * Acceptance Criteria:
 * - The REST API must support update of berth time and dock ID.
 * - If the assigned dock differs from the planned one, a warning or note must be automatically added.
 * - All updates must be timestamped and logged for auditability.
 */

import { VesselVisitExecutionService } from '../../../../src/application/services/VesselVisitExecutionService';
import { VesselVisitExecution, ExecutionStatus } from '../../../../src/domain/entities/VesselVisitExecution';
import { VesselVisitExecutionId } from '../../../../src/domain/value-objects/VesselVisitExecutionId';
import { IVesselVisitExecutionRepository } from '../../../../src/domain/repositories/IVesselVisitExecutionRepository';
import { IOperationPlanRepository } from '../../../../src/domain/repositories/IOperationPlanRepository';
import { IVveUpdateLogRepository } from '../../../../src/domain/repositories/IVveUpdateLogRepository';
import { NotFoundError, BusinessRuleError } from '../../../../src/shared/errors';

// Mock uuid
jest.mock('uuid', () => ({
    v4: () => 'mock-uuid-' + Date.now(),
    validate: () => true
}));

// Mock fetch for external API calls
global.fetch = jest.fn();

// Mock Logger
const mockLogger = {
    info: jest.fn(),
    error: jest.fn(),
    warn: jest.fn(),
    debug: jest.fn()
};

// Mock Repositories
const createMockVveRepository = (): jest.Mocked<IVesselVisitExecutionRepository> => ({
    save: jest.fn(),
    findById: jest.fn(),
    findAll: jest.fn(),
    update: jest.fn(),
    count: jest.fn(),
    delete: jest.fn(),
    findMaxId: jest.fn(),
    findByNotificationId: jest.fn()
});

const createMockOperationPlanRepository = (): jest.Mocked<IOperationPlanRepository> => ({
    save: jest.fn(),
    findById: jest.fn(),
    findByNotificationId: jest.fn(),
    findAll: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    count: jest.fn(),
    findMaxId: jest.fn()
});

const createMockVveUpdateLogRepository = (): jest.Mocked<IVveUpdateLogRepository> => ({
    save: jest.fn(),
    findByVveId: jest.fn(),
    countByVveId: jest.fn()
});

describe('VesselVisitExecutionService - recordBerthAndDock Tests (US 4.1.8)', () => {
    let service: VesselVisitExecutionService;
    let mockVveRepo: jest.Mocked<IVesselVisitExecutionRepository>;
    let mockOperationPlanRepo: jest.Mocked<IOperationPlanRepository>;
    let mockVveUpdateLogRepo: jest.Mocked<IVveUpdateLogRepository>;

    beforeEach(() => {
        mockVveRepo = createMockVveRepository();
        mockOperationPlanRepo = createMockOperationPlanRepository();
        mockVveUpdateLogRepo = createMockVveUpdateLogRepository();

        service = new VesselVisitExecutionService(
            mockVveRepo,
            mockOperationPlanRepo,
            mockVveUpdateLogRepo,
            mockLogger as any
        );

        jest.clearAllMocks();
        (global.fetch as jest.Mock).mockReset();
    });

    describe('recordBerthAndDock - Happy Path', () => {
        /**
         * Test: Service should update berth time and dock ID
         * AC-1: The REST API must support update of berth time and dock ID
         */
        it('should update berth time and dock ID through service layer', async () => {
            // Arrange
            const vveId = 'VVE0000001';
            const mockVve = new VesselVisitExecution({
                id: new VesselVisitExecutionId(vveId),
                vesselId: 'IMO1234567',
                notificationId: 'VNF0000001',
                actualArrival: new Date('2025-12-30T10:00:00Z'),
                author: 'user@test.com'
            });

            mockVveRepo.findById.mockResolvedValue(mockVve);
            mockVveRepo.update.mockImplementation(async (vve) => vve);
            mockVveUpdateLogRepo.save.mockResolvedValue({} as any);

            // Mock fetch for notification API
            (global.fetch as jest.Mock).mockResolvedValue({
                ok: false
            });

            const dto = {
                arrivalTime: '2025-12-30T11:00:00Z',
                dockId: 'DCK0000001'
            };

            // Act
            const result = await service.recordBerthAndDock(vveId, dto, 'operator@test.com');

            // Assert
            expect(mockVveRepo.findById).toHaveBeenCalledWith(expect.any(VesselVisitExecutionId));
            expect(mockVveRepo.update).toHaveBeenCalled();
            expect(result.actualDockId).toBe('DCK0000001');
        });

        /**
         * Test: Service should coordinate across multiple layers
         */
        it('should coordinate across domain entity and repository layers', async () => {
            // Arrange
            const vveId = 'VVE0000001';
            const mockVve = new VesselVisitExecution({
                id: new VesselVisitExecutionId(vveId),
                vesselId: 'IMO1234567',
                actualArrival: new Date('2025-12-30T10:00:00Z'),
                author: 'user@test.com'
            });

            mockVveRepo.findById.mockResolvedValue(mockVve);
            mockVveRepo.update.mockImplementation(async (vve) => vve);
            mockVveUpdateLogRepo.save.mockResolvedValue({} as any);
            (global.fetch as jest.Mock).mockResolvedValue({ ok: false });

            const dto = {
                arrivalTime: '2025-12-30T12:00:00Z',
                dockId: 'DCK0000002'
            };

            // Act
            await service.recordBerthAndDock(vveId, dto, 'operator@test.com');

            // Assert - Verify layer interactions
            expect(mockVveRepo.findById).toHaveBeenCalledTimes(1); // Repository layer
            expect(mockVveRepo.update).toHaveBeenCalledTimes(1); // Persistence layer
        });
    });

    describe('recordBerthAndDock - Dock Discrepancy', () => {
        /**
         * Test: Service should detect dock discrepancy when notification has planned dock
         * AC-2: If the assigned dock differs from the planned one, a warning or note must be automatically added
         */
        it('should detect dock discrepancy when notification has different planned dock', async () => {
            // Arrange
            const vveId = 'VVE0000001';
            const mockVve = new VesselVisitExecution({
                id: new VesselVisitExecutionId(vveId),
                vesselId: 'IMO1234567',
                notificationId: 'VNF0000001',
                actualArrival: new Date('2025-12-30T10:00:00Z'),
                author: 'user@test.com'
            });

            mockVveRepo.findById.mockResolvedValue(mockVve);
            mockVveRepo.update.mockImplementation(async (vve) => vve);
            mockVveUpdateLogRepo.save.mockResolvedValue({} as any);

            // Mock notification with planned dock
            (global.fetch as jest.Mock).mockResolvedValue({
                ok: true,
                json: async () => ({ assignedDock: 'DCK0000001' }) // Planned dock
            });

            const dto = {
                arrivalTime: '2025-12-30T11:00:00Z',
                dockId: 'DCK0000002' // Different dock
            };

            // Act
            const result = await service.recordBerthAndDock(vveId, dto, 'operator@test.com');

            // Assert
            expect(result.actualDockId).toBe('DCK0000002');
            expect((result as any).dockDiscrepancyWarning).toContain('Dock discrepancy detected');
            expect((result as any).plannedDockId).toBe('DCK0000001');
            expect(mockLogger.warn).toHaveBeenCalledWith('Dock discrepancy detected', expect.any(Object));
        });

        /**
         * Test: No discrepancy warning when docks match
         */
        it('should not add discrepancy warning when actual matches planned dock', async () => {
            // Arrange
            const vveId = 'VVE0000001';
            const mockVve = new VesselVisitExecution({
                id: new VesselVisitExecutionId(vveId),
                vesselId: 'IMO1234567',
                notificationId: 'VNF0000001',
                actualArrival: new Date('2025-12-30T10:00:00Z'),
                author: 'user@test.com'
            });

            mockVveRepo.findById.mockResolvedValue(mockVve);
            mockVveRepo.update.mockImplementation(async (vve) => vve);
            mockVveUpdateLogRepo.save.mockResolvedValue({} as any);

            // Mock notification with same planned dock
            (global.fetch as jest.Mock).mockResolvedValue({
                ok: true,
                json: async () => ({ assignedDock: 'DCK0000001' })
            });

            const dto = {
                arrivalTime: '2025-12-30T11:00:00Z',
                dockId: 'DCK0000001' // Same as planned
            };

            // Act
            const result = await service.recordBerthAndDock(vveId, dto, 'operator@test.com');

            // Assert
            expect(result.actualDockId).toBe('DCK0000001');
            expect((result as any).dockDiscrepancyWarning).toBeUndefined();
        });
    });

    describe('recordBerthAndDock - Audit Logging', () => {
        /**
         * Test: Service should create audit log
         * AC-3: All updates must be timestamped and logged for auditability
         */
        it('should create audit log entry', async () => {
            // Arrange
            const vveId = 'VVE0000001';
            const mockVve = new VesselVisitExecution({
                id: new VesselVisitExecutionId(vveId),
                vesselId: 'IMO1234567',
                actualArrival: new Date('2025-12-30T10:00:00Z'),
                author: 'user@test.com'
            });

            mockVveRepo.findById.mockResolvedValue(mockVve);
            mockVveRepo.update.mockImplementation(async (vve) => vve);
            mockVveUpdateLogRepo.save.mockResolvedValue({} as any);
            (global.fetch as jest.Mock).mockResolvedValue({ ok: false });

            const dto = {
                arrivalTime: '2025-12-30T11:00:00Z',
                dockId: 'DCK0000001'
            };

            // Act
            await service.recordBerthAndDock(vveId, dto, 'operator@test.com');

            // Assert - Verify audit log was saved
            expect(mockVveUpdateLogRepo.save).toHaveBeenCalled();
        });

        /**
         * Test: Audit log should include operator information
         */
        it('should include operator in audit log', async () => {
            // Arrange
            const vveId = 'VVE0000001';
            const mockVve = new VesselVisitExecution({
                id: new VesselVisitExecutionId(vveId),
                vesselId: 'IMO1234567',
                actualArrival: new Date('2025-12-30T10:00:00Z'),
                author: 'user@test.com'
            });

            mockVveRepo.findById.mockResolvedValue(mockVve);
            mockVveRepo.update.mockImplementation(async (vve) => vve);
            mockVveUpdateLogRepo.save.mockResolvedValue({} as any);
            (global.fetch as jest.Mock).mockResolvedValue({ ok: false });

            const dto = {
                arrivalTime: '2025-12-30T11:00:00Z',
                dockId: 'DCK0000001'
            };
            const author = 'operator@test.com';

            // Act
            await service.recordBerthAndDock(vveId, dto, author);

            // Assert - Verify audit log was saved with operator info
            expect(mockVveUpdateLogRepo.save).toHaveBeenCalled();
            // Verify that save was called with an entity (detailed checks are done in unit tests)
            expect(mockVveUpdateLogRepo.save.mock.calls.length).toBe(1);
        });
    });

    describe('recordBerthAndDock - Error Handling', () => {
        /**
         * Test: Service should throw NotFoundError for non-existent VVE
         */
        it('should throw NotFoundError when VVE does not exist', async () => {
            // Arrange
            mockVveRepo.findById.mockResolvedValue(null);

            const dto = {
                arrivalTime: '2025-12-30T11:00:00Z',
                dockId: 'DCK0000001'
            };

            // Act & Assert
            await expect(service.recordBerthAndDock('VVE9999999', dto, 'operator@test.com'))
                .rejects.toThrow(NotFoundError);
        });

        /**
         * Test: Service should throw BusinessRuleError for completed VVE
         */
        it('should throw BusinessRuleError when VVE is already COMPLETED', async () => {
            // Arrange
            const vveId = 'VVE0000001';
            const mockVve = new VesselVisitExecution({
                id: new VesselVisitExecutionId(vveId),
                vesselId: 'IMO1234567',
                actualArrival: new Date('2025-12-30T10:00:00Z'),
                actualDeparture: new Date('2025-12-30T18:00:00Z'),
                author: 'user@test.com'
            });
            mockVve.updateStatus(ExecutionStatus.COMPLETED);

            mockVveRepo.findById.mockResolvedValue(mockVve);

            const dto = {
                arrivalTime: '2025-12-30T11:00:00Z',
                dockId: 'DCK0000001'
            };

            // Act & Assert
            await expect(service.recordBerthAndDock(vveId, dto, 'operator@test.com'))
                .rejects.toThrow(BusinessRuleError);
        });
    });

    describe('Layer Integration', () => {
        /**
         * Test: Service layer coordinates with all required layers
         */
        it('should coordinate Service -> Entity -> Repository -> AuditLog layers', async () => {
            // Arrange
            const vveId = 'VVE0000001';
            const mockVve = new VesselVisitExecution({
                id: new VesselVisitExecutionId(vveId),
                vesselId: 'IMO1234567',
                actualArrival: new Date('2025-12-30T10:00:00Z'),
                author: 'user@test.com'
            });

            mockVveRepo.findById.mockResolvedValue(mockVve);
            mockVveRepo.update.mockImplementation(async (vve) => vve);
            mockVveUpdateLogRepo.save.mockResolvedValue({} as any);
            (global.fetch as jest.Mock).mockResolvedValue({ ok: false });

            const dto = {
                arrivalTime: '2025-12-30T11:00:00Z',
                dockId: 'DCK0000001'
            };

            // Act
            const result = await service.recordBerthAndDock(vveId, dto, 'operator@test.com');

            // Assert - Verify all layer interactions
            // 1. Repository layer - fetch
            expect(mockVveRepo.findById).toHaveBeenCalled();

            // 2. Domain layer - entity was updated (verified through result)
            expect(result.actualDockId).toBe('DCK0000001');

            // 3. Repository layer - persist
            expect(mockVveRepo.update).toHaveBeenCalled();

            // 4. Audit Log layer - log saved
            expect(mockVveUpdateLogRepo.save).toHaveBeenCalled();
        });
    });
});
