/**
 * Testes Funcionais com SUT = Sistema (isolamento do exterior)
 * User Story 4.1.3: Search and List Operation Plans
 * 
 * Testa o sistema completo com base de dados em memória (MongoDB Memory Server)
 * Isolamento total do exterior - sem dependências externas
 * Endpoint: GET /api/operation-plans
 * 
 * Acceptance Criteria:
 * - The REST API must support querying Operation Plans by date range and/or vessel identifier.
 * - The SPA must provide a searchable and filterable table showing plan summaries.
 * - Results must be sortable (e.g., by start time, vessel name, or expected delay).
 */

const request = require('supertest');
import express, { Express, Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { OperationPlanService } from '../../src/application/services/OperationPlanService';
import { OperationPlanController } from '../../src/api/controllers/OperationPlanController';
import { OperationPlanRepository } from '../../src/infrastructure/persistence/mongoose/repositories/OperationPlanRepository';

// Mock uuid to prevent ESM issues
jest.mock('uuid', () => ({
    v4: () => 'e2e-' + Math.random().toString(36).substring(2, 9) + '-' + Date.now(),
    validate: () => true
}));

// Mock Logger
const mockLogger = {
    info: jest.fn(),
    error: jest.fn(),
    warn: jest.fn(),
    debug: jest.fn()
};

describe('OperationPlan E2E - Search Tests (US 4.1.3)', () => {
    let app: Express;
    let mongoServer: MongoMemoryServer;
    let operationPlanRepo: OperationPlanRepository;
    let service: OperationPlanService;
    let controller: OperationPlanController;

    beforeAll(async () => {
        // Start MongoDB Memory Server for isolation
        mongoServer = await MongoMemoryServer.create();
        const mongoUri = mongoServer.getUri();

        // Connect to in-memory database
        await mongoose.connect(mongoUri);

        // Create real repositories (connected to in-memory DB)
        operationPlanRepo = new OperationPlanRepository();

        // Create service with real repository
        service = new OperationPlanService(operationPlanRepo, mockLogger as any);

        // Create controller
        controller = new OperationPlanController(service);

        // Create Express app
        app = express();
        app.use(express.json());

        // Mock auth middleware
        app.use((req: Request, res: Response, next: NextFunction) => {
            (req as any).user = { email: 'e2e-test-user@example.com' };
            next();
        });

        // Setup routes - US 4.1.3 endpoints
        app.post('/api/operation-plans', (req, res, next) => {
            controller.create(req, res, next);
        });

        app.get('/api/operation-plans', (req, res, next) => {
            controller.list(req, res, next);
        });

        app.get('/api/operation-plans/:id', (req, res, next) => {
            controller.getById(req, res, next);
        });

        // Error handler
        app.use((err: any, req: Request, res: Response, next: NextFunction) => {
            let status = err.statusCode || err.status || 500;
            if (err.name === 'ValidationError') status = 400;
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
    });

    // Helper to create a plan via API
    const createPlan = async (vesselName: string, vesselIMO: string) => {
        const response = await request(app)
            .post('/api/operation-plans')
            .send({
                notificationId: 'VNF' + Math.random().toString().slice(2, 9),
                vesselInfo: {
                    imo: vesselIMO,
                    name: vesselName,
                    assignedDock: 'DCK0000001'
                },
                operations: [{
                    type: 'LOADING',
                    containerIso: 'ISO22G1',
                    sequenceNumber: 1,
                    startTime: '2025-12-30T08:00:00Z',
                    endTime: '2025-12-30T10:00:00Z',
                    status: 'TO_START_NO_DELAY'
                }],
                metadata: {
                    author: 'test@example.com',
                    authorId: 'test-user-id',
                    authorEmail: 'test@example.com',
                    algorithmUsed: 'OPTIMAL'
                }
            });
        return response;
    };

    describe('Full System Flow - Search Operation Plans (US 4.1.3)', () => {
        /**
         * Test: Create plans and search them
         * AC-1: The REST API must support querying Operation Plans
         */
        it('should create plans and search them', async () => {
            // Arrange - Create multiple plans
            await createPlan('MAERSK SEALAND', 'IMO1234567');
            await createPlan('MSC OSCAR', 'IMO7654321');

            // Act - Search all plans
            const response = await request(app)
                .get('/api/operation-plans');

            // Assert
            expect(response.status).toBe(200);
            expect(response.body.data.length).toBe(2);
            expect(response.body.pagination.total).toBe(2);
        });

        /**
         * Test: Filter by vessel IMO
         * AC-1: Filter by vessel identifier
         */
        it('should filter plans by vessel IMO', async () => {
            // Arrange
            await createPlan('MAERSK', 'IMO1111111');
            await createPlan('MSC', 'IMO2222222');

            // Act
            const response = await request(app)
                .get('/api/operation-plans')
                .query({ vesselIMO: 'IMO1111111' });

            // Assert
            expect(response.status).toBe(200);
            expect(response.body.data.length).toBe(1);
            expect(response.body.data[0].vesselInfo.imo).toBe('IMO1111111');
        });

        /**
         * Test: Filter by vessel name
         * AC-2: Searchable table
         */
        it('should filter plans by vessel name', async () => {
            // Arrange
            await createPlan('MAERSK CONTAINER', 'IMO3333333');
            await createPlan('MSC CARGO', 'IMO4444444');

            // Act
            const response = await request(app)
                .get('/api/operation-plans')
                .query({ vesselName: 'MAERSK' });

            // Assert
            expect(response.status).toBe(200);
            expect(response.body.data.length).toBe(1);
            expect(response.body.data[0].vesselInfo.name).toContain('MAERSK');
        });

        /**
         * Test: Sort by createdAt
         * AC-3: Results must be sortable
         */
        it('should sort plans by createdAt descending', async () => {
            // Arrange
            await createPlan('FIRST', 'IMO5555555');
            await new Promise(r => setTimeout(r, 100)); // Small delay
            await createPlan('SECOND', 'IMO6666666');

            // Act
            const response = await request(app)
                .get('/api/operation-plans')
                .query({ sortBy: 'createdAt', sortOrder: 'desc' });

            // Assert
            expect(response.status).toBe(200);
            expect(response.body.data.length).toBe(2);
            // Newest first when sortOrder = desc
            expect(response.body.data[0].vesselInfo.name).toBe('SECOND');
        });

        /**
         * Test: Pagination
         */
        it('should paginate results correctly', async () => {
            // Arrange - Create 5 plans
            for (let i = 0; i < 5; i++) {
                await createPlan(`VESSEL${i}`, `IMO000000${i}`);
            }

            // Act - Get page 1 with limit 2
            const response = await request(app)
                .get('/api/operation-plans')
                .query({ page: 1, limit: 2 });

            // Assert
            expect(response.status).toBe(200);
            expect(response.body.data.length).toBe(2);
            expect(response.body.pagination.total).toBe(5);
            expect(response.body.pagination.totalPages).toBe(3);
            expect(response.body.pagination.page).toBe(1);
        });
    });

    describe('Response Content (US 4.1.3 - AC-2)', () => {
        /**
         * Test: Response includes all plan summary fields
         */
        it('should include plan summary fields in response', async () => {
            // Arrange
            await createPlan('MAERSK SEALAND', 'IMO7777777');

            // Act
            const response = await request(app)
                .get('/api/operation-plans');

            // Assert
            expect(response.status).toBe(200);
            const plan = response.body.data[0];

            // Vessel info
            expect(plan.vesselInfo).toBeDefined();
            expect(plan.vesselInfo.name).toBeDefined();
            expect(plan.vesselInfo.imo).toBeDefined();
            expect(plan.vesselInfo.assignedDock).toBeDefined();

            // Operations with start/end times
            expect(plan.operations).toBeDefined();
            expect(plan.operations[0].startTime).toBeDefined();
            expect(plan.operations[0].endTime).toBeDefined();

            // Metadata
            expect(plan.metadata).toBeDefined();
        });
    });

    describe('Error Handling - E2E Level', () => {
        /**
         * Test: Invalid date format
         */
        it('should return 400 for invalid date format', async () => {
            // Act
            const response = await request(app)
                .get('/api/operation-plans')
                .query({ date: '2025-12-30' }); // Wrong format

            // Assert
            expect(response.status).toBe(400);
        });

        /**
         * Test: Invalid status
         */
        it('should return 400 for invalid status', async () => {
            // Act
            const response = await request(app)
                .get('/api/operation-plans')
                .query({ statuses: 'INVALID' });

            // Assert
            expect(response.status).toBe(400);
        });
    });
});
