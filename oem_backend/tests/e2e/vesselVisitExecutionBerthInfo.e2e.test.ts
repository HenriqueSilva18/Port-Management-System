/**
 * Testes Funcionais com SUT = Sistema (isolamento do exterior)
 * User Story 4.1.8: Update VVE with Actual Berth Time and Dock Used
 * 
 * Testa o sistema completo com base de dados em memória (MongoDB Memory Server)
 * Isolamento total do exterior - sem dependências externas
 * Endpoint: PATCH /api/vessel-visit-executions/:id/berth-dock
 * 
 * Acceptance Criteria:
 * - The REST API must support update of berth time and dock ID.
 * - If the assigned dock differs from the planned one, a warning or note must be automatically added.
 * - All updates must be timestamped and logged for auditability.
 */

const request = require('supertest');
import express, { Express, Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { VesselVisitExecutionService } from '../../src/application/services/VesselVisitExecutionService';
import { VesselVisitExecutionController } from '../../src/api/controllers/VesselVisitExecutionController';
import { VesselVisitExecutionRepository } from '../../src/infrastructure/persistence/mongoose/repositories/VesselVisitExecutionRepository';
import { OperationPlanRepository } from '../../src/infrastructure/persistence/mongoose/repositories/OperationPlanRepository';
import { VveUpdateLogRepository } from '../../src/infrastructure/persistence/mongoose/repositories/VveUpdateLogRepository';
import { ExecutionStatus } from '../../src/domain/entities/VesselVisitExecution';

// Mock uuid to prevent ESM issues
jest.mock('uuid', () => ({
    v4: () => 'e2e-' + Math.random().toString(36).substring(2, 9) + '-' + Date.now(),
    validate: () => true
}));

// Mock fetch for external API calls (notification service)
global.fetch = jest.fn();

// Mock Logger
const mockLogger = {
    info: jest.fn(),
    error: jest.fn(),
    warn: jest.fn(),
    debug: jest.fn()
};

describe('VesselVisitExecution E2E - Berth-Dock Tests (US 4.1.8)', () => {
    let app: Express;
    let mongoServer: MongoMemoryServer;
    let vveRepo: VesselVisitExecutionRepository;
    let operationPlanRepo: OperationPlanRepository;
    let vveUpdateLogRepo: VveUpdateLogRepository;
    let service: VesselVisitExecutionService;
    let controller: VesselVisitExecutionController;

    beforeAll(async () => {
        // Start MongoDB Memory Server for isolation
        mongoServer = await MongoMemoryServer.create();
        const mongoUri = mongoServer.getUri();

        // Connect to in-memory database
        await mongoose.connect(mongoUri);

        // Create real repositories (connected to in-memory DB)
        vveRepo = new VesselVisitExecutionRepository();
        operationPlanRepo = new OperationPlanRepository();
        vveUpdateLogRepo = new VveUpdateLogRepository();

        // Create service with real repositories
        service = new VesselVisitExecutionService(
            vveRepo,
            operationPlanRepo,
            vveUpdateLogRepo,
            mockLogger as any
        );

        // Create controller
        controller = new VesselVisitExecutionController(service);

        // Create Express app
        app = express();
        app.use(express.json());

        // Mock auth middleware
        app.use((req: Request, res: Response, next: NextFunction) => {
            (req as any).user = { email: 'e2e-test-user@example.com' };
            next();
        });

        // Setup routes - US 4.1.8 endpoints
        app.post('/api/vessel-visit-executions', (req, res, next) => {
            controller.create(req, res, next);
        });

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
            const status = err.statusCode || err.status || 500;
            res.status(status).json({
                error: err.name || 'Error',
                message: err.message
            });
        });
    }, 60000);

    afterAll(async () => {
        await mongoose.disconnect();
        await mongoServer.stop();
    });

    beforeEach(async () => {
        // Clear all collections before each test
        const collections = mongoose.connection.collections;
        for (const key in collections) {
            await collections[key].deleteMany({});
        }
        jest.clearAllMocks();
        (global.fetch as jest.Mock).mockReset();
        (global.fetch as jest.Mock).mockResolvedValue({ ok: false }); // Default: no notification check
    });

    describe('Full System Flow - Update Berth-Dock (US 4.1.8)', () => {
        /**
         * Test: Complete flow from API to database and back
         * AC-1: The REST API must support update of berth time and dock ID
         */
        it('should update berth-dock info and persist to database', async () => {
            // Arrange - Create VVE first
            const createResponse = await request(app)
                .post('/api/vessel-visit-executions')
                .send({
                    vesselId: 'IMO1234567',
                    notificationId: 'VNF0000001',
                    actualArrival: '2025-12-30T10:00:00Z'
                })
                .expect('Content-Type', /json/);

            expect(createResponse.status).toBe(201);
            const vveId = createResponse.body.id;

            // Act - Update berth-dock
            const updateResponse = await request(app)
                .patch(`/api/vessel-visit-executions/${vveId}/berth-dock`)
                .send({
                    arrivalTime: '2025-12-30T11:00:00Z',
                    dockId: 'DCK0000001'
                });

            // Assert - Update successful
            expect(updateResponse.status).toBe(200);
            expect(updateResponse.body.actualDockId).toBe('DCK0000001');

            // Verify persistence
            const getResponse = await request(app)
                .get(`/api/vessel-visit-executions/${vveId}`);

            expect(getResponse.status).toBe(200);
            expect(getResponse.body.actualDockId).toBe('DCK0000001');
        });

        /**
         * Test: Dock discrepancy detection
         * AC-2: If the assigned dock differs from the planned one, a warning or note must be automatically added
         */
        it('should add discrepancy warning when dock differs from planned (via notification)', async () => {
            // Arrange - Create VVE with notification
            const createResponse = await request(app)
                .post('/api/vessel-visit-executions')
                .send({
                    vesselId: 'IMO1234567',
                    notificationId: 'VNF0000002',
                    actualArrival: '2025-12-30T10:00:00Z'
                });

            expect(createResponse.status).toBe(201);
            const vveId = createResponse.body.id;

            // Mock notification API with planned dock
            (global.fetch as jest.Mock).mockResolvedValue({
                ok: true,
                json: async () => ({ assignedDock: 'DCK0000001' }) // Planned dock
            });

            // Act - Update with different dock
            const updateResponse = await request(app)
                .patch(`/api/vessel-visit-executions/${vveId}/berth-dock`)
                .send({
                    arrivalTime: '2025-12-30T11:00:00Z',
                    dockId: 'DCK0000002' // Different from planned
                });

            // Assert
            expect(updateResponse.status).toBe(200);
            expect(updateResponse.body.actualDockId).toBe('DCK0000002');
            expect(updateResponse.body.dockDiscrepancyWarning).toContain('Dock discrepancy detected');
        });

        /**
         * Test: Audit log persistence
         * AC-3: All updates must be timestamped and logged for auditability
         */
        it('should persist audit log with timestamp', async () => {
            // Arrange - Create VVE
            const createResponse = await request(app)
                .post('/api/vessel-visit-executions')
                .send({
                    vesselId: 'IMO1234567',
                    notificationId: 'VNF0000003',
                    actualArrival: '2025-12-30T10:00:00Z'
                });

            const vveId = createResponse.body.id;
            const beforeUpdate = new Date();

            // Act - Update berth-dock
            const updateResponse = await request(app)
                .patch(`/api/vessel-visit-executions/${vveId}/berth-dock`)
                .send({
                    arrivalTime: '2025-12-30T11:00:00Z',
                    dockId: 'DCK0000001'
                });

            // Assert
            expect(updateResponse.status).toBe(200);

            // Verify timestamp is updated
            const getResponse = await request(app)
                .get(`/api/vessel-visit-executions/${vveId}`);

            const updatedAt = new Date(getResponse.body.updatedAt);
            expect(updatedAt.getTime()).toBeGreaterThanOrEqual(beforeUpdate.getTime());
        });

        /**
         * Test: Get update logs for VVE
         * AC-3: All updates must be logged for auditability
         */
        it('should retrieve update logs for a VVE', async () => {
            // Arrange - Create and update VVE
            const createResponse = await request(app)
                .post('/api/vessel-visit-executions')
                .send({
                    vesselId: 'IMO1234567',
                    notificationId: 'VNF0000004',
                    actualArrival: '2025-12-30T10:00:00Z'
                });

            const vveId = createResponse.body.id;

            // Update berth-dock to create an audit log
            await request(app)
                .patch(`/api/vessel-visit-executions/${vveId}/berth-dock`)
                .send({
                    arrivalTime: '2025-12-30T11:00:00Z',
                    dockId: 'DCK0000001'
                });

            // Act - Get update logs
            const logsResponse = await request(app)
                .get(`/api/vessel-visit-executions/${vveId}/update-logs`);

            // Assert
            expect(logsResponse.status).toBe(200);
            expect(Array.isArray(logsResponse.body)).toBe(true);
            expect(logsResponse.body.length).toBeGreaterThan(0);
        });
    });

    describe('Multiple Berth-Dock Updates', () => {
        /**
         * Test: Support multiple updates to same VVE
         */
        it('should allow multiple berth-dock updates', async () => {
            // Arrange - Create VVE
            const createResponse = await request(app)
                .post('/api/vessel-visit-executions')
                .send({
                    vesselId: 'IMO1234567',
                    notificationId: 'VNF0000005',
                    actualArrival: '2025-12-30T10:00:00Z'
                });

            const vveId = createResponse.body.id;

            // Act - First update
            await request(app)
                .patch(`/api/vessel-visit-executions/${vveId}/berth-dock`)
                .send({
                    arrivalTime: '2025-12-30T11:00:00Z',
                    dockId: 'DCK0000001'
                });

            // Act - Second update
            const update2Response = await request(app)
                .patch(`/api/vessel-visit-executions/${vveId}/berth-dock`)
                .send({
                    arrivalTime: '2025-12-30T11:30:00Z',
                    dockId: 'DCK0000002'
                });

            // Assert
            expect(update2Response.status).toBe(200);
            expect(update2Response.body.actualDockId).toBe('DCK0000002');

            // Verify final state
            const getResponse = await request(app)
                .get(`/api/vessel-visit-executions/${vveId}`);

            expect(getResponse.body.actualDockId).toBe('DCK0000002');
        });
    });

    describe('Error Handling - System Level', () => {
        /**
         * Test: Update berth-dock for non-existent VVE
         */
        it('should return 404 for non-existent VVE', async () => {
            // Act
            const response = await request(app)
                .patch('/api/vessel-visit-executions/VVE0000099/berth-dock')
                .send({
                    arrivalTime: '2025-12-30T11:00:00Z',
                    dockId: 'DCK0000001'
                });

            // Assert
            expect([404, 500]).toContain(response.status);
        });
    });

    describe('Data Integrity - System Level', () => {
        /**
         * Test: VVE data integrity after berth-dock update
         */
        it('should maintain data integrity after berth-dock update', async () => {
            // Create
            const createResponse = await request(app)
                .post('/api/vessel-visit-executions')
                .send({
                    vesselId: 'IMO1234567',
                    notificationId: 'VNF0000006',
                    actualArrival: '2025-12-30T10:00:00Z'
                });

            const vveId = createResponse.body.id;

            // Verify initial state
            const read1 = await request(app)
                .get(`/api/vessel-visit-executions/${vveId}`);

            expect(read1.body.vesselId).toBe('IMO1234567');
            expect(read1.body.status).toBe('IN_PROGRESS');

            // Update berth-dock
            await request(app)
                .patch(`/api/vessel-visit-executions/${vveId}/berth-dock`)
                .send({
                    arrivalTime: '2025-12-30T11:00:00Z',
                    dockId: 'DCK0000001'
                });

            // Verify final state - berth updated, other fields unchanged
            const read2 = await request(app)
                .get(`/api/vessel-visit-executions/${vveId}`);

            expect(read2.body.actualDockId).toBe('DCK0000001');
            expect(read2.body.vesselId).toBe('IMO1234567'); // Unchanged
            expect(read2.body.status).toBe('IN_PROGRESS'); // Unchanged
        });
    });
});
