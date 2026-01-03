/**
 * Testes Funcionais de Caixa Opaca com SUT = Aplicação
 * User Story 4.1.3: Search and List Operation Plans
 * 
 * Testa a API REST completa com isolamento do exterior (mocks de repositórios)
 * Endpoint: GET /api/operation-plans
 * 
 * Acceptance Criteria:
 * - The REST API must support querying Operation Plans by date range and/or vessel identifier.
 * - The SPA must provide a searchable and filterable table showing plan summaries.
 * - Results must be sortable (e.g., by start time, vessel name, or expected delay).
 */

const request = require('supertest');

// Mock uuid to prevent ESM issues with jest
jest.mock('uuid', () => ({
    v4: () => '00000000-0000-0000-0000-000000000000',
    validate: () => true
}));

import express, { Express, Request, Response, NextFunction } from 'express';
import { OperationPlanService } from '../../../src/application/services/OperationPlanService';
import { OperationPlanController } from '../../../src/api/controllers/OperationPlanController';
import { IOperationPlanRepository, EnhancedPlanFilters, EnhancedPagination } from '../../../src/domain/repositories';
import { OperationPlan, OperationType, OperationStatus } from '../../../src/domain/entities/OperationPlan';
import { OperationPlanId } from '../../../src/domain/value-objects/OperationPlanId';

// Mock Logger
const mockLogger = {
    info: jest.fn(),
    error: jest.fn(),
    warn: jest.fn(),
    debug: jest.fn()
};

// Mock Repository
const createMockRepository = (): jest.Mocked<IOperationPlanRepository> => ({
    save: jest.fn(),
    findById: jest.fn(),
    findByNotificationId: jest.fn(),
    findAll: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    count: jest.fn(),
    findMaxId: jest.fn()
});

// Helper to create mock OperationPlan with correct types
const createMockPlan = (id: string, vesselName: string, vesselIMO: string): OperationPlan => {
    return new OperationPlan({
        id: new OperationPlanId(id),
        notificationId: `VNF${id.slice(3)}`,
        vesselInfo: {
            imo: vesselIMO,
            name: vesselName,
            assignedDock: 'DCK0000001'
        },
        operations: [{
            type: OperationType.LOADING,
            containerIso: 'ISO22G1',
            sequenceNumber: 1,
            startTime: new Date('2025-12-30T08:00:00Z'),
            endTime: new Date('2025-12-30T10:00:00Z'),
            status: OperationStatus.TO_START_NO_DELAY
        }],
        metadata: {
            author: 'test@example.com',
            authorId: 'test-user-id',
            authorEmail: 'test@example.com',
            algorithmUsed: 'OPTIMAL',
            creationDate: new Date()
        }
    });
};

describe('OperationPlan API - Search Endpoint Tests (US 4.1.3)', () => {
    let app: Express;
    let mockRepo: jest.Mocked<IOperationPlanRepository>;
    let service: OperationPlanService;
    let controller: OperationPlanController;

    beforeAll(() => {
        mockRepo = createMockRepository();
        service = new OperationPlanService(mockRepo, mockLogger as any);
        controller = new OperationPlanController(service);

        app = express();
        app.use(express.json());

        // Mock auth middleware
        app.use((req: Request, res: Response, next: NextFunction) => {
            (req as any).user = { email: 'test-user@example.com' };
            next();
        });

        // Setup routes
        app.get('/api/operation-plans', (req, res, next) => {
            controller.list(req, res, next);
        });

        // Error handler
        app.use((err: any, req: Request, res: Response, next: NextFunction) => {
            let status = err.statusCode || err.status || 500;
            if (err.name === 'ValidationError') status = 400;
            res.status(status).json({ error: err.name, message: err.message });
        });
    });

    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('GET /api/operation-plans - AC-1: Query by date range and vessel', () => {
        it('should return paginated list of operation plans', async () => {
            const mockPlans = [
                createMockPlan('OPL0000001', 'MAERSK SEALAND', 'IMO1234567'),
                createMockPlan('OPL0000002', 'MSC OSCAR', 'IMO7654321')
            ];

            mockRepo.findAll.mockResolvedValue(mockPlans);
            mockRepo.count.mockResolvedValue(2);

            const response = await request(app).get('/api/operation-plans');

            expect(response.status).toBe(200);
            expect(response.body.data).toHaveLength(2);
            expect(response.body.pagination.total).toBe(2);
        });

        it('should filter operation plans by date range', async () => {
            mockRepo.findAll.mockResolvedValue([]);
            mockRepo.count.mockResolvedValue(0);

            const response = await request(app)
                .get('/api/operation-plans')
                .query({ startDate: '01-12-2025', endDate: '31-12-2025' });

            expect(response.status).toBe(200);
            const filters = mockRepo.findAll.mock.calls[0][0] as EnhancedPlanFilters;
            expect(filters.targetDateStart).toBeDefined();
            expect(filters.targetDateEnd).toBeDefined();
        });

        it('should filter operation plans by vessel IMO', async () => {
            const mockPlan = createMockPlan('OPL0000001', 'MAERSK', 'IMO1234567');
            mockRepo.findAll.mockResolvedValue([mockPlan]);
            mockRepo.count.mockResolvedValue(1);

            const response = await request(app)
                .get('/api/operation-plans')
                .query({ vesselIMO: 'IMO1234567' });

            expect(response.status).toBe(200);
            const filters = mockRepo.findAll.mock.calls[0][0] as EnhancedPlanFilters;
            expect(filters.vesselIMO).toBe('IMO1234567');
        });

        it('should filter operation plans by vessel name', async () => {
            mockRepo.findAll.mockResolvedValue([]);
            mockRepo.count.mockResolvedValue(0);

            const response = await request(app)
                .get('/api/operation-plans')
                .query({ vesselName: 'MAERSK' });

            expect(response.status).toBe(200);
            const filters = mockRepo.findAll.mock.calls[0][0] as EnhancedPlanFilters;
            expect(filters.vesselName).toBe('MAERSK');
        });
    });

    describe('GET /api/operation-plans - AC-3: Sortable results', () => {
        it('should sort operation plans by start time ascending', async () => {
            mockRepo.findAll.mockResolvedValue([]);
            mockRepo.count.mockResolvedValue(0);

            const response = await request(app)
                .get('/api/operation-plans')
                .query({ sortBy: 'startTime', sortOrder: 'asc' });

            expect(response.status).toBe(200);
            const pagination = mockRepo.findAll.mock.calls[0][1] as EnhancedPagination;
            expect(pagination.sortBy).toEqual({ field: 'startTime', order: 'asc' });
        });

        it('should sort operation plans by createdAt descending', async () => {
            mockRepo.findAll.mockResolvedValue([]);
            mockRepo.count.mockResolvedValue(0);

            const response = await request(app)
                .get('/api/operation-plans')
                .query({ sortBy: 'createdAt', sortOrder: 'desc' });

            expect(response.status).toBe(200);
            const pagination = mockRepo.findAll.mock.calls[0][1] as EnhancedPagination;
            expect(pagination.sortBy).toEqual({ field: 'createdAt', order: 'desc' });
        });
    });

    describe('GET /api/operation-plans - AC-2: Plan summaries', () => {
        it('should include vessel info in response', async () => {
            const mockPlan = createMockPlan('OPL0000001', 'MAERSK SEALAND', 'IMO1234567');
            mockRepo.findAll.mockResolvedValue([mockPlan]);
            mockRepo.count.mockResolvedValue(1);

            const response = await request(app).get('/api/operation-plans');

            expect(response.status).toBe(200);
            expect(response.body.data[0].vesselInfo).toBeDefined();
            expect(response.body.data[0].vesselInfo.name).toBe('MAERSK SEALAND');
            expect(response.body.data[0].vesselInfo.imo).toBe('IMO1234567');
        });

        it('should include operations with start/end times', async () => {
            const mockPlan = createMockPlan('OPL0000001', 'MAERSK', 'IMO1234567');
            mockRepo.findAll.mockResolvedValue([mockPlan]);
            mockRepo.count.mockResolvedValue(1);

            const response = await request(app).get('/api/operation-plans');

            expect(response.status).toBe(200);
            expect(response.body.data[0].operations).toBeDefined();
            expect(response.body.data[0].operations[0].startTime).toBeDefined();
            expect(response.body.data[0].operations[0].endTime).toBeDefined();
        });
    });

    describe('Pagination', () => {
        it('should support pagination parameters', async () => {
            mockRepo.findAll.mockResolvedValue([]);
            mockRepo.count.mockResolvedValue(100);

            const response = await request(app)
                .get('/api/operation-plans')
                .query({ page: 2, limit: 10 });

            expect(response.status).toBe(200);
            expect(response.body.pagination.page).toBe(2);
            expect(response.body.pagination.limit).toBe(10);
            expect(response.body.pagination.totalPages).toBe(10);
        });
    });

    describe('Error Handling', () => {
        it('should return 400 for invalid date range', async () => {
            const response = await request(app)
                .get('/api/operation-plans')
                .query({ startDate: '31-12-2025', endDate: '01-12-2025' });

            expect(response.status).toBe(400);
        });

        it('should return 400 for invalid status value', async () => {
            const response = await request(app)
                .get('/api/operation-plans')
                .query({ statuses: 'INVALID_STATUS' });

            expect(response.status).toBe(400);
        });
    });
});
