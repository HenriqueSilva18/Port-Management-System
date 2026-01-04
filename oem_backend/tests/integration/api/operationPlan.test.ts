
/**
 * Aggregate Integration Tests (US 4.1.2) - Operation Plan Scheduling
 * 
 * Scope: Aggregate (Integration)
 * Group: Controller + Service + Domain Model
 * Dependencies: Repository (Mocked)
 * Validation: Data flow between Controller, Service, and Domain layers.
 */

const request = require('supertest');
import express, { Express, Request, Response, NextFunction } from 'express';
import { OperationPlan, Operation, OperationType, OperationStatus } from '../../../src/domain/entities/OperationPlan';
import { OperationPlanId } from '../../../src/domain/value-objects/OperationPlanId';
import { OperationPlanService } from '../../../src/application/services/OperationPlanService';
// Mock AuditLogRepository to prevent DB connection attempts
jest.mock('../../../src/infrastructure/persistence/mongoose/repositories/AuditLogRepository', () => {
    return {
        AuditLogRepository: jest.fn().mockImplementation(() => {
            return {
                create: jest.fn().mockResolvedValue({})
            };
        })
    };
});

import { OperationPlanController } from '../../../src/api/controllers/OperationPlanController';
import { IOperationPlanRepository, PlanFilters, Pagination } from '../../../src/domain/repositories/IOperationPlanRepository';
import { NotFoundError } from '../../../src/shared/errors';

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

describe('Operation Plan Aggregate Integration Tests', () => {
    let app: Express;
    let mockRepo: jest.Mocked<IOperationPlanRepository>;
    let service: OperationPlanService;
    let controller: OperationPlanController;

    beforeAll(() => {
        // 1. Setup Mock Repository
        mockRepo = createMockRepository();

        // 2. Instantiate Real Service with Mock Repo
        service = new OperationPlanService(mockRepo, mockLogger as any);

        // 3. Instantiate Real Controller with Real Service
        controller = new OperationPlanController(service);

        // 4. Setup Express App
        app = express();
        app.use(express.json());

        // 5. Define Routes (mirroring definitions in operationPlanRoutes.ts)

        // Authorization Middleware Mock
        const authMock = (req: Request, res: Response, next: NextFunction) => {
            // Mock user attach if needed
            next();
        };

        app.post('/api/operation-plans', authMock, (req, res, next) => controller.create(req, res, next));
        app.get('/api/operation-plans', authMock, (req, res, next) => controller.list(req, res, next));
        app.get('/api/operation-plans/:id', authMock, (req, res, next) => controller.getById(req, res, next));
        app.put('/api/operation-plans/:id', authMock, (req, res, next) => controller.update(req, res, next));
        app.delete('/api/operation-plans/:id', authMock, (req, res, next) => controller.delete(req, res, next));

        // Error Handling Middleware
        app.use((err: any, req: Request, res: Response, next: NextFunction) => {
            let status = err.statusCode || 500;

            if (err.name === 'NotFoundError') {
                status = 404;
            } else if (err.name === 'ValidationError') {
                status = 400;
            }

            res.status(status).json({
                error: err.name || 'Error',
                message: err.message
            });
        });
    });

    const mockFetch = jest.fn();
    global.fetch = mockFetch;

    beforeEach(() => {
        jest.clearAllMocks();
        mockFetch.mockClear();
        mockRepo.count.mockResolvedValue(0);
    });

    describe('POST /api/operation-plans - Create', () => {
        it('should create operation plan and return 201', async () => {
            // Arrange
            // Service will return this domain entity
            const expectedPlan = new OperationPlan({
                id: new OperationPlanId('OPL0000001'),
                notificationId: 'VVN123',
                operations: [{
                    type: OperationType.LOADING,
                    containerIso: 'CNT123',
                    sequenceNumber: 1,
                    startTime: new Date('2025-01-01T10:00:00Z'),
                    endTime: new Date('2025-01-01T11:00:00Z'),
                    status: OperationStatus.TO_START_NO_DELAY
                }],
                metadata: {
                    creationDate: new Date(),
                    author: 'Test User',
                    authorId: 'U1',
                    authorEmail: 'test@example.com',
                    algorithmUsed: 'simple'
                }
            });

            mockRepo.save.mockResolvedValue(expectedPlan);

            const payload = {
                notificationId: 'VVN123',
                operations: [{
                    type: 'LOADING',
                    containerIso: 'CNT123',
                    sequenceNumber: 1,
                    startTime: '2025-01-01T10:00:00Z',
                    endTime: '2025-01-01T11:00:00Z',
                    status: 'TO_START_NO_DELAY'
                }],
                metadata: {
                    author: 'Test User',
                    authorId: 'U1',
                    authorEmail: 'test@example.com',
                    algorithmUsed: 'simple'
                }
            };

            // Act
            const response = await request(app)
                .post('/api/operation-plans')
                .send(payload)
                .expect('Content-Type', /json/);

            // Assert
            expect(response.status).toBe(201);
            expect(response.body.id).toBe('OPL0000001');
            expect(mockRepo.save).toHaveBeenCalledTimes(1);
        });

        it('should propagate errors from Domain/Service (e.g. invalid sequence)', async () => {
            // Arrange
            mockRepo.save.mockImplementation(() => {
                throw new Error('Some domain error');
            });

            const payload = {
                notificationId: 'VVN123',
                operations: [], // Invalid empty operations
                metadata: {
                    author: 'Test User',
                    authorId: 'U1',
                    authorEmail: 'test@example.com',
                    algorithmUsed: 'simple'
                }
            };

            // Act
            const response = await request(app)
                .post('/api/operation-plans')
                .send(payload);

            // Assert
            // Since logic is in aggregate, service might throw before repo save if entity validation fails
            // But here we mock expected failure for integration flow check
            expect(response.status).toBe(400);
        });
    });

    describe('GET /api/operation-plans - List', () => {
        it('should return list of operation plans with 200', async () => {
            // Arrange
            const plans = [
                new OperationPlan({
                    id: new OperationPlanId('OPL0000001'),
                    notificationId: 'VVN123',
                    operations: [{
                        type: OperationType.LOADING,
                        containerIso: 'CNT123',
                        sequenceNumber: 1,
                        startTime: new Date(),
                        endTime: new Date(Date.now() + 3600000),
                        status: OperationStatus.TO_START_NO_DELAY
                    }],
                    metadata: { creationDate: new Date(), author: 'U1', authorId: 'U1', authorEmail: 'u1@e.c', algorithmUsed: 'A' }
                })
            ];
            mockRepo.findAll.mockResolvedValue(plans);
            mockRepo.count.mockResolvedValue(1);

            // Act
            const response = await request(app)
                .get('/api/operation-plans')
                .query({ page: 1, limit: 10 });

            // Assert
            expect(response.status).toBe(200);
            expect(response.body.data).toHaveLength(1);
            expect(response.body.pagination.total).toBe(1);
        });
    });

    describe('GET /api/operation-plans/:id - GetById', () => {
        it('should return 200 and plan if found', async () => {
            // Arrange
            const plan = new OperationPlan({
                id: new OperationPlanId('OPL0000001'),
                notificationId: 'VVN123',
                operations: [{
                    type: OperationType.LOADING,
                    containerIso: 'CNT123',
                    sequenceNumber: 1,
                    startTime: new Date(),
                    endTime: new Date(Date.now() + 3600000),
                    status: OperationStatus.TO_START_NO_DELAY
                }],
                metadata: { creationDate: new Date(), author: 'U1', authorId: 'U1', authorEmail: 'u1@e.c', algorithmUsed: 'A' }
            });
            mockRepo.findById.mockResolvedValue(plan);

            // Act
            const response = await request(app).get('/api/operation-plans/OPL0000001');

            // Assert
            expect(response.status).toBe(200);
            expect(response.body.id).toBe('OPL0000001');
        });

        it('should return 404 if not found', async () => {
            // Arrange
            mockRepo.findById.mockResolvedValue(null);

            // Act
            const response = await request(app).get('/api/operation-plans/OPL0000001');

            // Assert
            expect(response.status).toBe(404);
        });
    });

    describe('PUT /api/operation-plans/:id - Update', () => {
        it('should update plan and return 200', async () => {
            // Arrange
            const existingPlan = new OperationPlan({
                id: new OperationPlanId('OPL0000001'),
                notificationId: 'VVN123',
                operations: [{
                    type: OperationType.LOADING,
                    containerIso: 'CNT123',
                    sequenceNumber: 1,
                    startTime: new Date(),
                    endTime: new Date(Date.now() + 3600000),
                    status: OperationStatus.TO_START_NO_DELAY
                }],
                metadata: { creationDate: new Date(), author: 'U1', authorId: 'U1', authorEmail: 'u1@e.c', algorithmUsed: 'A' }
            });

            mockRepo.findById.mockResolvedValue(existingPlan); // Found first
            mockRepo.update.mockResolvedValue(existingPlan);   // Then updated

            const payload = {
                reasonForChange: 'Update test',
                authorId: 'U2',
                authorEmail: 'u2@e.c',
                operations: [{
                    type: 'LOADING',
                    containerIso: 'CNT123',
                    sequenceNumber: 1,
                    startTime: new Date().toISOString(),
                    endTime: new Date(Date.now() + 3600000).toISOString(),
                    status: 'TO_START_NO_DELAY',
                    assignedCrane: 'C1',
                    assignedStaff: ['S1']
                }]
            };

            // Act
            const response = await request(app)
                .put('/api/operation-plans/OPL0000001')
                .send(payload);

            // Assert
            expect(response.status).toBe(200);
            expect(mockRepo.update).toHaveBeenCalled();
        });

        it('should return warnings when updating triggers a conflict', async () => {
            // Arrange
            const existingPlan = new OperationPlan({
                id: new OperationPlanId('OPL0000001'),
                notificationId: 'VVN123',
                operations: [{
                    type: 'LOADING' as any,
                    containerIso: 'CONT-DUMMY',
                    sequenceNumber: 1,
                    startTime: new Date(),
                    endTime: new Date(Date.now() + 3600000),
                    status: 'TO_START_NO_DELAY' as any
                }],
                metadata: { creationDate: new Date(), author: 'U1', authorId: 'U1', authorEmail: 'u1@e.c', algorithmUsed: 'A' }
            });
            mockRepo.findById.mockResolvedValue(existingPlan);

            // Mock Repo Update to return the updated plan (even if not accurate logic, we just need it to return something)
            mockRepo.update.mockResolvedValue(existingPlan);

            // Mock Fetch to return available crane
            // First call: getPhysicalResources
            // Second call: getStaffMembers
            mockFetch
                .mockResolvedValueOnce({
                    ok: true,
                    json: async () => ([{
                        code: 'CRANE-01',
                        status: 'OPERATIONAL',
                        operationalWindows: [] // Available 24/7 if empty
                    }])
                })
                .mockResolvedValueOnce({
                    ok: true,
                    json: async () => ([]) // No staff for this test
                });

            // Two overlapping operations on same crane
            const payload = {
                reasonForChange: 'Conflict test',
                authorId: 'U2',
                authorEmail: 'u2@e.c',
                operations: [
                    {
                        type: 'LOADING',
                        containerIso: 'CONT-A',
                        sequenceNumber: 1,
                        startTime: '2025-01-01T10:00:00Z',
                        endTime: '2025-01-01T11:00:00Z',
                        status: 'TO_START_NO_DELAY',
                        assignedCrane: 'CRANE-01'
                    },
                    {
                        type: 'LOADING',
                        containerIso: 'CONT-B',
                        sequenceNumber: 2,
                        startTime: '2025-01-01T10:30:00Z', // Overlaps
                        endTime: '2025-01-01T11:30:00Z',
                        status: 'TO_START_NO_DELAY',
                        assignedCrane: 'CRANE-01'
                    }
                ]
            };

            // Act
            const response = await request(app)
                .put('/api/operation-plans/OPL0000001')
                .send(payload);

            // Assert
            expect(response.status).toBe(200);
            expect(response.body.warnings).toBeDefined();
            expect(response.body.warnings.length).toBeGreaterThan(0);

            const conflictWarning = response.body.warnings.find((w: any) => w.code === 'CRANE_CONFLICT');
            expect(conflictWarning).toBeDefined();
            expect(conflictWarning.message).toContain("Crane 'CRANE-01' has");
        });

        it('should return 404 if updating non-existent plan', async () => {
            // Arrange
            mockRepo.findById.mockResolvedValue(null);

            // Act
            const response = await request(app)
                .put('/api/operation-plans/OPL0000001')
                .send({ reasonForChange: 'r', authorId: 'a', authorEmail: 'e' });

            // Assert
            expect(response.status).toBe(404);
        });
    });

    describe('DELETE /api/operation-plans/:id - Delete', () => {
        it('should delete plan and return 204', async () => {
            // Arrange
            const plan = new OperationPlan({
                id: new OperationPlanId('OPL0000001'),
                notificationId: 'VVN123',
                operations: [{
                    type: OperationType.LOADING,
                    containerIso: 'CNT123',
                    sequenceNumber: 1,
                    startTime: new Date(),
                    endTime: new Date(Date.now() + 3600000),
                    status: OperationStatus.TO_START_NO_DELAY
                }],
                metadata: { creationDate: new Date(), author: 'U1', authorId: 'U1', authorEmail: 'u1@e.c', algorithmUsed: 'A' }
            });
            mockRepo.findById.mockResolvedValue(plan);
            mockRepo.delete.mockResolvedValue();

            // Act
            const response = await request(app).delete('/api/operation-plans/OPL0000001');

            // Assert
            expect(response.status).toBe(204);
            expect(mockRepo.delete).toHaveBeenCalled();
        });

        it('should return 404 if deleting non-existent plan', async () => {
            // Arrange
            mockRepo.findById.mockResolvedValue(null);

            // Act
            const response = await request(app).delete('/api/operation-plans/OPL0000001');

            // Assert
            expect(response.status).toBe(404);
        });
    });

});
