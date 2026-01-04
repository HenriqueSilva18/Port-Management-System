// Mock uuid to prevent ESM issues with jest
jest.mock('uuid', () => ({
    v4: () => '00000000-0000-0000-0000-000000000000',
    validate: () => true
}));

import { VesselVisitExecutionService } from '../../../../src/application/services/VesselVisitExecutionService';
import {
    IVesselVisitExecutionRepository,
    IOperationPlanRepository,
    IVveUpdateLogRepository
} from '../../../../src/domain/repositories';
import { VesselVisitExecution, ExecutionStatus } from '../../../../src/domain/entities/VesselVisitExecution';
import { VesselVisitExecutionId } from '../../../../src/domain/value-objects/VesselVisitExecutionId';
import { CreateVesselVisitExecutionDTO, UpdateVesselVisitExecutionDTO, ExecutionStatusDTO } from '../../../../src/application/dtos/VesselVisitExecutionDTO';
import { BusinessRuleError, NotFoundError } from '../../../../src/shared/errors';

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

describe('VesselVisitExecutionService - Unit Tests (US 4.1.7)', () => {
    let service: VesselVisitExecutionService;
    let mockVveRepo: jest.Mocked<IVesselVisitExecutionRepository>;
    let mockOperationPlanRepo: jest.Mocked<IOperationPlanRepository>;
    let mockVveUpdateLogRepo: jest.Mocked<IVveUpdateLogRepository>;

    beforeEach(() => {
        jest.clearAllMocks();
        mockVveRepo = createMockVveRepository();
        mockOperationPlanRepo = createMockOperationPlanRepository();
        mockVveUpdateLogRepo = createMockVveUpdateLogRepository();

        service = new VesselVisitExecutionService(
            mockVveRepo,
            mockOperationPlanRepo,
            mockVveUpdateLogRepo,
            mockLogger as any
        );
    });

    describe('createExecution', () => {
        it('should create a VVE successfully', async () => {
            // Arrange
            const dto: CreateVesselVisitExecutionDTO = {
                vesselId: 'IMO1234567',
                notificationId: 'VNF0000001',
                actualArrival: '2025-12-30T10:00:00Z'
            };
            const author = 'test-user';

            mockVveRepo.findByNotificationId.mockResolvedValue(null);
            mockVveRepo.count.mockResolvedValue(0);
            mockVveRepo.save.mockImplementation(async (vve) => vve);

            // Act
            const result = await service.createExecution(dto, author);

            // Assert
            expect(result).toBeDefined();
            expect(result.id).toMatch(/^VVE\d{7}$/);
            expect(result.vesselId).toBe(dto.vesselId);
            expect(result.status).toBe(ExecutionStatusDTO.IN_PROGRESS);
            expect(mockVveRepo.save).toHaveBeenCalledTimes(1);
        });

        it('should throw BusinessRuleError if VVE already exists for notification', async () => {
            // Arrange
            const dto: CreateVesselVisitExecutionDTO = {
                vesselId: 'IMO1234567',
                notificationId: 'VNF0000001',
                actualArrival: '2025-12-30T10:00:00Z'
            };
            const author = 'test-user';

            // Simulate existing VVE
            mockVveRepo.findByNotificationId.mockResolvedValue({} as VesselVisitExecution);

            // Act & Assert
            await expect(service.createExecution(dto, author))
                .rejects.toThrow(BusinessRuleError);
        });
    });

    describe('getExecution', () => {
        it('should return VVE dto if found', async () => {
            // Arrange
            const vveId = 'VVE0000001';
            const mockVve = new VesselVisitExecution({
                id: new VesselVisitExecutionId(vveId),
                vesselId: 'IMO1234567',
                actualArrival: new Date(),
                author: 'test-user'
            });

            mockVveRepo.findById.mockResolvedValue(mockVve);

            // Act
            const result = await service.getExecution(vveId);

            // Assert
            expect(result.id).toBe(vveId);
            expect(mockVveRepo.findById).toHaveBeenCalledWith(expect.any(VesselVisitExecutionId));
        });

        it('should throw NotFoundError if VVE not found', async () => {
            // Arrange
            mockVveRepo.findById.mockResolvedValue(null);

            // Act & Assert
            await expect(service.getExecution('VVE9999999'))
                .rejects.toThrow(NotFoundError);
        });
    });

    describe('updateExecution', () => {
        it('should update VVE fields successfully', async () => {
            // Arrange
            const vveId = 'VVE0000001';
            const mockVve = new VesselVisitExecution({
                id: new VesselVisitExecutionId(vveId),
                vesselId: 'IMO1234567',
                actualArrival: new Date('2025-12-30T09:00:00Z'),
                author: 'test-user',
                status: ExecutionStatus.IN_PROGRESS
            });

            mockVveRepo.findById.mockResolvedValue(mockVve);
            mockVveRepo.update.mockImplementation(async (vve) => vve);

            const updateDto: UpdateVesselVisitExecutionDTO = {
                actualDeparture: '2025-12-30T18:00:00Z',
                status: ExecutionStatusDTO.COMPLETED
            };

            // Act
            const result = await service.updateExecution(vveId, updateDto);

            // Assert
            expect(result.actualDeparture).toBeDefined();
            expect(result.status).toBe(ExecutionStatusDTO.COMPLETED);
            expect(mockVveRepo.update).toHaveBeenCalled();
        });
    });

    describe('completeExecution', () => {
        it('should complete VVE successfully', async () => {
            // Arrange
            const vveId = 'VVE0000001';
            const mockVve = new VesselVisitExecution({
                id: new VesselVisitExecutionId(vveId),
                vesselId: 'IMO1234567',
                actualArrival: new Date('2025-12-30T09:00:00Z'),
                author: 'test-user',
                status: ExecutionStatus.IN_PROGRESS
            });

            // Mock complete method on entity
            mockVve.complete = jest.fn();

            mockVveRepo.findById.mockResolvedValue(mockVve);
            mockVveRepo.update.mockImplementation(async (vve) => vve);

            const completeDto = {
                unberthTime: '2025-12-30T17:00:00Z',
                departureTime: '2025-12-30T18:00:00Z'
            };

            // Act
            await service.completeExecution(vveId, completeDto);

            // Assert
            expect(mockVve.complete).toHaveBeenCalledWith(
                new Date(completeDto.unberthTime),
                new Date(completeDto.departureTime)
            );
            expect(mockVveRepo.update).toHaveBeenCalled();
            expect(mockVveUpdateLogRepo.save).toHaveBeenCalled();
        });

        it('should throw NotFoundError if VVE not found', async () => {
            // Arrange
            mockVveRepo.findById.mockResolvedValue(null);

            // Act & Assert
            await expect(service.completeExecution('VVE9999999', {
                unberthTime: '2025-12-30T17:00:00Z',
                departureTime: '2025-12-30T18:00:00Z'
            })).rejects.toThrow(NotFoundError);
        });
    });
});
