import { ComplementaryTaskService } from '../../../../src/application/services/ComplementaryTaskService';
import { IComplementaryTaskRepository } from '../../../../src/domain/repositories/IComplementaryTaskRepository';
import { IVesselVisitExecutionRepository } from '../../../../src/domain/repositories/IVesselVisitExecutionRepository';
import { Logger } from '../../../../src/shared/logger/logger';
import { ComplementaryTask } from '../../../../src/domain/entities/ComplementaryTask';
import { VesselVisitExecutionId } from '../../../../src/domain/value-objects/VesselVisitExecutionId';
import { NotFoundError } from '../../../../src/shared/errors';
import { TaskStatus } from '../../../../src/domain/entities/ComplementaryTask';
import { CreateComplementaryTaskDTO, TaskStatusDTO } from '../../../../src/application/dtos/ComplementaryTaskDTO';

describe('ComplementaryTaskService', () => {
    let service: ComplementaryTaskService;
    let taskRepo: jest.Mocked<IComplementaryTaskRepository>;
    let vveRepo: jest.Mocked<IVesselVisitExecutionRepository>;
    let logger: jest.Mocked<Logger>;

    beforeEach(() => {
        // Mock Repositories
        taskRepo = {
            save: jest.fn(),
            findById: jest.fn(),
            findAll: jest.fn(),
            count: jest.fn(),
            update: jest.fn(),
            delete: jest.fn(),
            getEfficiencyStatistics: jest.fn()
        } as unknown as jest.Mocked<IComplementaryTaskRepository>;

        vveRepo = {
            save: jest.fn(),
            findById: jest.fn(),
            findAll: jest.fn()
        } as unknown as jest.Mocked<IVesselVisitExecutionRepository>;

        logger = {
            info: jest.fn(),
            error: jest.fn(),
            warn: jest.fn(),
            debug: jest.fn()
        } as unknown as jest.Mocked<Logger>;

        service = new ComplementaryTaskService(taskRepo, vveRepo, logger);
    });

    describe('createTask', () => {
        const createDto: CreateComplementaryTaskDTO = {
            id: 'CTASK0000001',
            vesselVisitExecutionId: 'VVE0000001',
            categoryId: 'CAT01',
            description: 'Test task',
            duration: 3600,
            status: TaskStatusDTO.PENDING
        };

        it('should create a task successfully when VVE exists', async () => {
            // Arrange
            vveRepo.findById.mockResolvedValue({ id: new VesselVisitExecutionId('VVE0000001') } as any);
            taskRepo.save.mockImplementation(async (task) => task);

            // Act
            const result = await service.createTask(createDto);

            // Assert
            expect(result).toBeDefined();
            expect(result.id).toBe(createDto.id);
            expect(vveRepo.findById).toHaveBeenCalledWith(expect.any(VesselVisitExecutionId));
            expect(taskRepo.save).toHaveBeenCalled();
        });

        it('should throw NotFoundError when VVE does not exist', async () => {
            // Arrange
            vveRepo.findById.mockResolvedValue(null);

            // Act & Assert
            await expect(service.createTask(createDto))
                .rejects.toThrow(NotFoundError);
            expect(taskRepo.save).not.toHaveBeenCalled();
        });
    });

    describe('getTask', () => {
        it('should return a task when it exists', async () => {
            // Arrange
            const task = new ComplementaryTask({
                id: 'CTASK0000001',
                vesselVisitExecutionId: new VesselVisitExecutionId('VVE0000001'),
                categoryId: 'CAT01',
                description: 'Test task',
                duration: 3600
            });
            taskRepo.findById.mockResolvedValue(task);

            // Act
            const result = await service.getTask('CTASK0000001');

            // Assert
            expect(result).toBeDefined();
            expect(result.id).toBe('CTASK0000001');
        });

        it('should throw NotFoundError when task does not exist', async () => {
            // Arrange
            taskRepo.findById.mockResolvedValue(null);

            // Act & Assert
            await expect(service.getTask('CTASK0000001'))
                .rejects.toThrow(NotFoundError);
        });
    });

    describe('listTasks', () => {
        it('should return paginated tasks', async () => {
            // Arrange
            const tasks = [
                new ComplementaryTask({
                    id: 'CTASK0000001',
                    vesselVisitExecutionId: new VesselVisitExecutionId('VVE0000001'),
                    categoryId: 'CAT01',
                    description: 'Test task 1',
                    duration: 3600
                }),
                new ComplementaryTask({
                    id: 'CTASK0000002',
                    vesselVisitExecutionId: new VesselVisitExecutionId('VVE0000001'),
                    categoryId: 'CAT01',
                    description: 'Test task 2',
                    duration: 1800
                })
            ];

            taskRepo.findAll.mockResolvedValue(tasks);
            taskRepo.count.mockResolvedValue(2);

            // Act
            const result = await service.listTasks({}, { page: 1, limit: 10 });

            // Assert
            expect(result.data).toHaveLength(2);
            expect(result.pagination.total).toBe(2);
        });
    });

    describe('updateTask', () => {
        it('should update task successfully', async () => {
            // Arrange
            const existingTask = new ComplementaryTask({
                id: 'CTASK0000001',
                vesselVisitExecutionId: new VesselVisitExecutionId('VVE0000001'),
                categoryId: 'CAT01',
                description: 'Test task',
                duration: 3600,
                status: TaskStatus.PENDING
            });

            taskRepo.findById.mockResolvedValue(existingTask);
            taskRepo.update.mockImplementation(async (t) => t);

            // Act
            const result = await service.updateTask('CTASK0000001', {
                status: TaskStatusDTO.IN_PROGRESS,
                duration: 4000
            });

            // Assert
            expect(result.status).toBe(TaskStatusDTO.IN_PROGRESS);
            expect(result.duration).toBe(4000);
            expect(taskRepo.update).toHaveBeenCalled();
        });

        it('should throw NotFoundError when updating non-existent task', async () => {
            // Arrange
            taskRepo.findById.mockResolvedValue(null);

            // Act & Assert
            await expect(service.updateTask('CTASK9999999', { duration: 100 }))
                .rejects.toThrow(NotFoundError);
        });
    });
});
