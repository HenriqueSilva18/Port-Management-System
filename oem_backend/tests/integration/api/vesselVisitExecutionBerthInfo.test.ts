/**
 * Testes Funcionais de Caixa Opaca com SUT = Aplicação
 * User Story 4.1.8: Update VVE with Actual Berth Time and Dock Used
 * 
 * Testa a API REST completa com isolamento do exterior (mocks de repositórios)
 * Endpoint: PATCH /api/vessel-visit-executions/:id/berth-dock
 * 
 * Acceptance Criteria:
 * - The REST API must support update of berth time and dock ID.
 * - If the assigned dock differs from the planned one, a warning or note must be automatically added.
 * - All updates must be timestamped and logged for auditability.
 */

const request = require('supertest');

// Mock uuid to prevent ESM issues with jest
jest.mock('uuid', () => ({
    v4: () => '00000000-0000-0000-0000-000000000000',
    validate: () => true
}));

import express, { Express, Request, Response, NextFunction } from 'express';
import { VesselVisitExecution, ExecutionStatus } from '../../../src/domain/entities/VesselVisitExecution';
import { VesselVisitExecutionId } from '../../../src/domain/value-objects/VesselVisitExecutionId';

import { VesselVisitExecutionService } from '../../../src/application/services/VesselVisitExecutionService';
import { VesselVisitExecutionController } from '../../../src/api/controllers/VesselVisitExecutionController';
import { IVesselVisitExecutionRepository } from '../../../src/domain/repositories/IVesselVisitExecutionRepository';
import { IOperationPlanRepository } from '../../../src/domain/repositories/IOperationPlanRepository';
import { IVveUpdateLogRepository } from '../../../src/domain/repositories/IVveUpdateLogRepository';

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

describe('VesselVisitExecution API - Berth-Dock Endpoint Tests (US 4.1.8)', () => {
    let app: Express;
    let mockVveRepo: jest.Mocked<IVesselVisitExecutionRepository>;
    let mockOperationPlanRepo: jest.Mocked<IOperationPlanRepository>;
    let mockVveUpdateLogRepo: jest.Mocked<IVveUpdateLogRepository>;
    let service: VesselVisitExecutionService;
    let controller: VesselVisitExecutionController;

    beforeAll(() => {
        // Create mock repositories
        mockVveRepo = createMockVveRepository();
        mockOperationPlanRepo = createMockOperationPlanRepository();
        mockVveUpdateLogRepo = createMockVveUpdateLogRepository();

        // Create service with mocks
        service = new VesselVisitExecutionService(
            mockVveRepo,
            mockOperationPlanRepo,
            mockVveUpdateLogRepo,
            mockLogger as any
        );

        // Create controller
        controller = new VesselVisitExecutionController(service);

        // Create Express app
        app = express();
        app.use(express.json());

        // Mock auth middleware - inject author
        app.use((req: Request, res: Response, next: NextFunction) => {
            (req as any).user = { email: 'test-user@example.com' };
            next();
        });

        // Setup routes - US 4.1.8 endpoint
        app.get('/api/vessel-visit-executions/:id', (req, res, next) => {
            controller.getById(req, res, next);
        });

        app.patch('/api/vessel-visit-executions/:id/berth-dock', (req, res, next) => {
            controller.recordBerth(req, res, next);
        });

        app.get('/api/vessel-visit-executions/:id/update-logs', (req, res, next) => {
            controller.getUpdateLogs(req, res, next);
        });

        // Error handler
        app.use((err: any, req: Request, res: Response, next: NextFunction) => {
            let status = err.statusCode || err.status || 500;

            if (err.name === 'NotFoundError') {
                status = 404;
            } else if (err.name === 'BusinessRuleError' || err.name === 'ValidationError') {
                status = 400;
            }

            res.status(status).json({
                error: err.name || 'Error',
                message: err.message
            });
        });
    });

    beforeEach(() => {
        jest.clearAllMocks();
        (global.fetch as jest.Mock).mockReset();
        (global.fetch as jest.Mock).mockResolvedValue({ ok: false }); // Default: no notification check
    });

    describe('PATCH /api/vessel-visit-executions/:id/berth-dock', () => {
        /**
         * Test: Update berth time and dock ID
         * AC-1: The REST API must support update of berth time and dock ID
         */
        it('should update berth time and dock ID and return 200', async () => {
            // Arrange
            const mockVve = new VesselVisitExecution({
                id: new VesselVisitExecutionId('VVE0000001'),
                vesselId: 'IMO1234567',
                notificationId: 'VNF0000001',
                actualArrival: new Date('2025-12-30T10:00:00Z'),
                author: 'user@test.com'
            });

            mockVveRepo.findById.mockResolvedValue(mockVve);
            mockVveRepo.update.mockImplementation(async (vve) => vve);
            mockVveUpdateLogRepo.save.mockResolvedValue({} as any);

            const requestBody = {
                arrivalTime: '2025-12-30T11:00:00Z',
                dockId: 'DCK0000001'
            };

            // Act
            const response = await request(app)
                .patch('/api/vessel-visit-executions/VVE0000001/berth-dock')
                .send(requestBody);

            // Assert
            expect(response.status).toBe(200);
            expect(response.body.actualDockId).toBe('DCK0000001');
        });

        /**
         * Test: Detect dock discrepancy
         * AC-2: If the assigned dock differs from the planned one, a warning or note must be automatically added
         */
        it('should add discrepancy warning when dock differs from planned', async () => {
            // Arrange
            const mockVve = new VesselVisitExecution({
                id: new VesselVisitExecutionId('VVE0000001'),
                vesselId: 'IMO1234567',
                notificationId: 'VNF0000001',
                actualArrival: new Date('2025-12-30T10:00:00Z'),
                author: 'user@test.com'
            });

            mockVveRepo.findById.mockResolvedValue(mockVve);
            mockVveRepo.update.mockImplementation(async (vve) => vve);
            mockVveUpdateLogRepo.save.mockResolvedValue({} as any);

            // Mock notification API with planned dock
            (global.fetch as jest.Mock).mockResolvedValue({
                ok: true,
                json: async () => ({ assignedDock: 'DCK0000001' }) // Planned dock
            });

            const requestBody = {
                arrivalTime: '2025-12-30T11:00:00Z',
                dockId: 'DCK0000002' // Different dock
            };

            // Act
            const response = await request(app)
                .patch('/api/vessel-visit-executions/VVE0000001/berth-dock')
                .send(requestBody);

            // Assert
            expect(response.status).toBe(200);
            expect(response.body.actualDockId).toBe('DCK0000002');
            expect(response.body.dockDiscrepancyWarning).toContain('Dock discrepancy detected');
            expect(response.body.plannedDockId).toBe('DCK0000001');
        });

        /**
         * Test: No discrepancy when docks match
         */
        it('should not add discrepancy warning when docks match', async () => {
            // Arrange
            const mockVve = new VesselVisitExecution({
                id: new VesselVisitExecutionId('VVE0000001'),
                vesselId: 'IMO1234567',
                notificationId: 'VNF0000001',
                actualArrival: new Date('2025-12-30T10:00:00Z'),
                author: 'user@test.com'
            });

            mockVveRepo.findById.mockResolvedValue(mockVve);
            mockVveRepo.update.mockImplementation(async (vve) => vve);
            mockVveUpdateLogRepo.save.mockResolvedValue({} as any);

            // Mock notification API with same planned dock
            (global.fetch as jest.Mock).mockResolvedValue({
                ok: true,
                json: async () => ({ assignedDock: 'DCK0000001' })
            });

            const requestBody = {
                arrivalTime: '2025-12-30T11:00:00Z',
                dockId: 'DCK0000001' // Same as planned
            };

            // Act
            const response = await request(app)
                .patch('/api/vessel-visit-executions/VVE0000001/berth-dock')
                .send(requestBody);

            // Assert
            expect(response.status).toBe(200);
            expect(response.body.dockDiscrepancyWarning).toBeUndefined();
        });

        /**
         * Test: Audit log is created
         * AC-3: All updates must be timestamped and logged for auditability
         */
        it('should create audit log entry when berth info is updated', async () => {
            // Arrange
            const mockVve = new VesselVisitExecution({
                id: new VesselVisitExecutionId('VVE0000001'),
                vesselId: 'IMO1234567',
                actualArrival: new Date('2025-12-30T10:00:00Z'),
                author: 'user@test.com'
            });

            mockVveRepo.findById.mockResolvedValue(mockVve);
            mockVveRepo.update.mockImplementation(async (vve) => vve);
            mockVveUpdateLogRepo.save.mockResolvedValue({} as any);

            const requestBody = {
                arrivalTime: '2025-12-30T11:00:00Z',
                dockId: 'DCK0000001'
            };

            // Act
            const response = await request(app)
                .patch('/api/vessel-visit-executions/VVE0000001/berth-dock')
                .send(requestBody);

            // Assert
            expect(response.status).toBe(200);
            expect(mockVveUpdateLogRepo.save).toHaveBeenCalled();
        });

        /**
         * Test: Non-existent VVE returns 404
         */
        it('should return 404 when VVE not found', async () => {
            // Arrange
            mockVveRepo.findById.mockResolvedValue(null);

            const requestBody = {
                arrivalTime: '2025-12-30T11:00:00Z',
                dockId: 'DCK0000001'
            };

            // Act
            const response = await request(app)
                .patch('/api/vessel-visit-executions/VVE9999999/berth-dock')
                .send(requestBody);

            // Assert
            expect(response.status).toBe(404);
        });

        /**
         * Test: VVE must be IN_PROGRESS to update
         */
        it('should return 400 when VVE is not IN_PROGRESS', async () => {
            // Arrange
            const mockVve = new VesselVisitExecution({
                id: new VesselVisitExecutionId('VVE0000001'),
                vesselId: 'IMO1234567',
                actualArrival: new Date('2025-12-30T10:00:00Z'),
                actualDeparture: new Date('2025-12-30T18:00:00Z'),
                author: 'user@test.com'
            });
            mockVve.updateStatus(ExecutionStatus.COMPLETED);

            mockVveRepo.findById.mockResolvedValue(mockVve);

            const requestBody = {
                arrivalTime: '2025-12-30T11:00:00Z',
                dockId: 'DCK0000001'
            };

            // Act
            const response = await request(app)
                .patch('/api/vessel-visit-executions/VVE0000001/berth-dock')
                .send(requestBody);

            // Assert
            expect(response.status).toBe(400);
        });
    });

    describe('GET /api/vessel-visit-executions/:id - Berth Info', () => {
        /**
         * Test: Get VVE with berth info
         */
        it('should return VVE with berth info', async () => {
            // Arrange
            const mockVve = new VesselVisitExecution({
                id: new VesselVisitExecutionId('VVE0000001'),
                vesselId: 'IMO1234567',
                notificationId: 'VNF0000001',
                actualArrival: new Date('2025-12-30T10:00:00Z'),
                author: 'user@test.com',
                actualDockId: 'DCK0000001'
            });

            mockVveRepo.findById.mockResolvedValue(mockVve);

            // Act
            const response = await request(app)
                .get('/api/vessel-visit-executions/VVE0000001');

            // Assert
            expect(response.status).toBe(200);
            expect(response.body.actualDockId).toBe('DCK0000001');
        });
    });

    describe('Response Content Type', () => {
        /**
         * Test: API returns JSON content type
         */
        it('should return application/json content type', async () => {
            // Arrange
            const mockVve = new VesselVisitExecution({
                id: new VesselVisitExecutionId('VVE0000001'),
                vesselId: 'IMO1234567',
                actualArrival: new Date('2025-12-30T10:00:00Z'),
                author: 'user@test.com'
            });

            mockVveRepo.findById.mockResolvedValue(mockVve);
            mockVveRepo.update.mockImplementation(async (vve) => vve);
            mockVveUpdateLogRepo.save.mockResolvedValue({} as any);

            const requestBody = {
                arrivalTime: '2025-12-30T11:00:00Z',
                dockId: 'DCK0000001'
            };

            // Act
            const response = await request(app)
                .patch('/api/vessel-visit-executions/VVE0000001/berth-dock')
                .send(requestBody);

            // Assert
            expect(response.headers['content-type']).toMatch(/application\/json/);
        });
    });
});
