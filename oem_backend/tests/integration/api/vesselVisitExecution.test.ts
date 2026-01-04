/**
 * Testes Funcionais de Caixa Opaca com SUT = Aplicação
 * User Story 4.1.7: Create VVE when vessel arrives at port
 * 
 * Testa a API REST completa com isolamento do exterior (mocks de repositórios)
 * 
 * Acceptance Criteria:
 * - The REST API must allow creating a new VVE referencing an existing VVN
 * - Recorded fields must include vessel identifier, actual arrival time, and creator user ID
 * - An automatic VVE identifier must be assigned, whose pattern is like VVN IDs
 * - Once created, the VVE must be marked as "In Progress"
 */

const request = require('supertest');

// Mock uuid to prevent ESM issues with jest
jest.mock('uuid', () => ({
  v4: () => '00000000-0000-0000-0000-000000000000',
  validate: () => true
}));

import express, { Express, Request, Response, NextFunction } from 'express';
import { VesselVisitExecution, ExecutionStatus, ExecutedOperationStatus } from '../../../src/domain/entities/VesselVisitExecution';
import { VesselVisitExecutionId } from '../../../src/domain/value-objects/VesselVisitExecutionId';
import { OperationPlan, OperationStatus, OperationType } from '../../../src/domain/entities/OperationPlan';
import { OperationPlanId } from '../../../src/domain/value-objects/OperationPlanId';

import { VesselVisitExecutionService } from '../../../src/application/services/VesselVisitExecutionService';
import { VesselVisitExecutionController } from '../../../src/api/controllers/VesselVisitExecutionController';
import { IVesselVisitExecutionRepository } from '../../../src/domain/repositories/IVesselVisitExecutionRepository';
import { IOperationPlanRepository } from '../../../src/domain/repositories/IOperationPlanRepository';
import { IVveUpdateLogRepository } from '../../../src/domain/repositories/IVveUpdateLogRepository';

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

describe('VesselVisitExecution API Integration Tests (US 4.1.7)', () => {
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

    // Setup routes
    app.post('/api/vessel-visit-executions', (req, res, next) => {
      controller.create(req, res, next);
    });

    app.get('/api/vessel-visit-executions', (req, res, next) => {
      controller.list(req, res, next);
    });

    app.get('/api/vessel-visit-executions/:id', (req, res, next) => {
      controller.getById(req, res, next);
    });

    app.post('/api/vessel-visit-executions/:id/arrival', (req, res, next) => {
      controller.recordArrival(req, res, next);
    });

    app.post('/api/vessel-visit-executions/:id/departure', (req, res, next) => {
      controller.recordDeparture(req, res, next);
    });

    app.post('/api/vessel-visit-executions/:id/complete', (req, res, next) => {
      controller.complete(req, res, next);
    });

    app.patch('/api/vessel-visit-executions/:id/operations', (req, res, next) => {
      controller.updateOperations(req, res, next);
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
  });

  describe('POST /api/vessel-visit-executions', () => {
    /**
     * Test: Create VVE with valid data
     * AC: The REST API must allow creating a new VVE referencing an existing VVN
     */
    it('should create VVE and return 201 with valid data', async () => {
      // Arrange
      mockVveRepo.count.mockResolvedValue(0);
      mockVveRepo.save.mockImplementation(async (vve) => vve);

      const requestBody = {
        vesselId: 'IMO1234567',
        notificationId: 'VNF0000001',
        actualArrival: '2025-12-30T10:00:00Z'
      };

      // Act
      const response = await request(app)
        .post('/api/vessel-visit-executions')
        .send(requestBody)
        .expect('Content-Type', /json/);

      // Assert
      expect(response.status).toBe(201);
      expect(response.body.id).toBe('VVE0000001');
      expect(response.body.vesselId).toBe('IMO1234567');
      expect(response.body.status).toBe(ExecutionStatus.IN_PROGRESS);
    });

    /**
     * Test: VVE ID follows pattern VVE + 7 digits
     * AC: An automatic VVE identifier must be assigned, whose pattern is like VVN IDs
     */
    it('should generate VVE ID with correct pattern', async () => {
      // Arrange
      mockVveRepo.count.mockResolvedValue(5);
      mockVveRepo.findMaxId.mockResolvedValue('VVE0000005');
      mockVveRepo.save.mockImplementation(async (vve) => vve);

      const requestBody = {
        vesselId: 'IMO9074729',
        notificationId: 'VNF0000002',
        actualArrival: '2025-12-30T14:00:00Z'
      };

      // Act
      const response = await request(app)
        .post('/api/vessel-visit-executions')
        .send(requestBody);

      // Assert
      expect(response.status).toBe(201);
      expect(response.body.id).toMatch(/^VVE\d{7}$/);
      expect(response.body.id).toBe('VVE0000006');
    });

    /**
     * Test: VVE includes all required fields
     * AC: Recorded fields must include vessel identifier, actual arrival time, and creator user ID
     */
    it('should include vessel identifier, arrival time, and author in response', async () => {
      // Arrange
      mockVveRepo.count.mockResolvedValue(0);
      mockVveRepo.save.mockImplementation(async (vve) => vve);

      const requestBody = {
        vesselId: 'IMO9319466',
        notificationId: 'VNF0000003',
        actualArrival: '2025-12-30T08:30:00Z'
      };

      // Act
      const response = await request(app)
        .post('/api/vessel-visit-executions')
        .send(requestBody);

      // Assert
      expect(response.status).toBe(201);
      expect(response.body.vesselId).toBe('IMO9319466');
      expect(response.body.actualArrival).toBe('2025-12-30T08:30:00.000Z');
      expect(response.body.author).toBe('test-user@example.com');
    });

    /**
     * Test: VVE status is IN_PROGRESS on creation
     * AC: Once created, the VVE must be marked as "In Progress"
     */
    it('should set status to IN_PROGRESS on creation', async () => {
      // Arrange
      mockVveRepo.count.mockResolvedValue(0);
      mockVveRepo.save.mockImplementation(async (vve) => vve);

      const requestBody = {
        vesselId: 'IMO1234567',
        notificationId: 'VNF0000001',
        actualArrival: '2025-12-30T10:00:00Z'
      };

      // Act
      const response = await request(app)
        .post('/api/vessel-visit-executions')
        .send(requestBody);

      // Assert
      expect(response.status).toBe(201);
      expect(response.body.status).toBe('IN_PROGRESS');
    });

    /**
     * Test: Missing required field returns 400
     */
    it('should return 400 when vesselId is missing', async () => {
      // Arrange
      const requestBody = {
        notificationId: 'VNF0000001',
        actualArrival: '2025-12-30T10:00:00Z'
      };

      // Act
      const response = await request(app)
        .post('/api/vessel-visit-executions')
        .send(requestBody);

      // Assert
      expect(response.status).toBe(400);
    });

    /**
     * Test: Invalid arrival time format returns 400
     */
    it('should return 400 for invalid arrival time format', async () => {
      // Arrange
      mockVveRepo.count.mockResolvedValue(0);
      mockVveRepo.save.mockRejectedValue(new Error('Invalid date'));

      const requestBody = {
        vesselId: 'IMO1234567',
        notificationId: 'VNF0000001',
        actualArrival: 'invalid-date'
      };

      // Act
      const response = await request(app)
        .post('/api/vessel-visit-executions')
        .send(requestBody);

      // Assert
      expect(response.status).toBeGreaterThanOrEqual(400);
    });
  });

  describe('GET /api/vessel-visit-executions', () => {
    /**
     * Test: List all VVEs returns 200
     */
    it('should return 200 with list of VVEs', async () => {
      // Arrange
      const mockVves = [
        new VesselVisitExecution({
          id: new VesselVisitExecutionId('VVE0000001'),
          vesselId: 'IMO1234567',
          actualArrival: new Date('2025-12-30T10:00:00Z'),
          author: 'user@test.com'
        })
      ];

      mockVveRepo.findAll.mockResolvedValue(mockVves);
      mockVveRepo.count.mockResolvedValue(1);

      // Act
      const response = await request(app)
        .get('/api/vessel-visit-executions')
        .expect('Content-Type', /json/);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.pagination).toBeDefined();
    });

    /**
     * Test: List with filters
     */
    it('should apply filters when listing VVEs', async () => {
      // Arrange
      mockVveRepo.findAll.mockResolvedValue([]);
      mockVveRepo.count.mockResolvedValue(0);

      // Act
      const response = await request(app)
        .get('/api/vessel-visit-executions')
        .query({ vesselId: 'IMO1234567', status: 'IN_PROGRESS' });

      // Assert
      expect(response.status).toBe(200);
      expect(mockVveRepo.findAll).toHaveBeenCalled();
    });
  });

  describe('GET /api/vessel-visit-executions/:id', () => {
    /**
     * Test: Get VVE by ID returns 200
     */
    it('should return 200 with VVE data when found', async () => {
      // Arrange
      const mockVve = new VesselVisitExecution({
        id: new VesselVisitExecutionId('VVE0000001'),
        vesselId: 'IMO1234567',
        notificationId: 'VNF0000001',
        actualArrival: new Date('2025-12-30T10:00:00Z'),
        author: 'user@test.com'
      });

      mockVveRepo.findById.mockResolvedValue(mockVve);

      // Act
      const response = await request(app)
        .get('/api/vessel-visit-executions/VVE0000001')
        .expect('Content-Type', /json/);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.id).toBe('VVE0000001');
      expect(response.body.vesselId).toBe('IMO1234567');
    });

    /**
     * Test: Get non-existent VVE returns 404
     */
    it('should return 404 when VVE not found', async () => {
      // Arrange
      mockVveRepo.findById.mockResolvedValue(null);

      // Act
      const response = await request(app)
        .get('/api/vessel-visit-executions/VVE9999999');

      // Assert
      expect(response.status).toBe(404);
    });
  });

  describe('PATCH /api/vessel-visit-executions/:id/arrival', () => {
    /**
     * Test: Record arrival time returns 200
     */
    it('should update arrival time and return 200', async () => {
      // Arrange
      const mockVve = new VesselVisitExecution({
        id: new VesselVisitExecutionId('VVE0000001'),
        vesselId: 'IMO1234567',
        actualArrival: new Date('2025-12-30T10:00:00Z'),
        author: 'user@test.com'
      });

      mockVveRepo.findById.mockResolvedValue(mockVve);
      mockVveRepo.update.mockImplementation(async (vve) => vve);

      const requestBody = {
        arrivalTime: '2025-12-30T12:00:00Z'
      };

      // Act
      const response = await request(app)
        .post('/api/vessel-visit-executions/VVE0000001/arrival')
        .send(requestBody);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.actualArrival).toBe('2025-12-30T12:00:00.000Z');
    });
  });

  describe('POST /api/vessel-visit-executions/:id/departure', () => {
    /**
     * Test: Record departure time returns 200 and sets status to COMPLETED
     */
    it('should update departure time and complete VVE', async () => {
      // Arrange
      const mockVve = new VesselVisitExecution({
        id: new VesselVisitExecutionId('VVE0000001'),
        vesselId: 'IMO1234567',
        actualArrival: new Date('2025-12-30T10:00:00Z'),
        author: 'user@test.com'
      });

      mockVveRepo.findById.mockResolvedValue(mockVve);
      mockVveRepo.update.mockImplementation(async (vve) => vve);

      const requestBody = {
        departureTime: '2025-12-30T18:00:00Z'
      };

      // Act
      const response = await request(app)
        .post('/api/vessel-visit-executions/VVE0000001/departure')
        .send(requestBody);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.actualDeparture).toBe('2025-12-30T18:00:00.000Z');
      expect(response.body.status).toBe('COMPLETED');
    });
  });

  describe('POST /api/vessel-visit-executions/:id/complete', () => {
    /**
     * Test: Complete VVE returns 200
     * AC: US 4.1.11 - Mark as completed with unberth and departure times
     */
    it('should complete VVE and return 200', async () => {
      // Arrange
      const mockVve = new VesselVisitExecution({
        id: new VesselVisitExecutionId('VVE0000001'),
        vesselId: 'IMO1234567',
        actualArrival: new Date('2025-12-30T10:00:00Z'),
        author: 'user@test.com',
        status: ExecutionStatus.IN_PROGRESS
      });

      // Mock complete method - although in integration test we usually rely on real domain logic, 
      // here we are mocking the repo so the domain entity behavior is what matters. 
      // But we need to ensure the service calls repo.update.

      mockVveRepo.findById.mockResolvedValue(mockVve);
      mockVveRepo.update.mockImplementation(async (vve) => vve);
      mockVveUpdateLogRepo.save.mockResolvedValue({} as any);

      const requestBody = {
        unberthTime: '2025-12-30T17:00:00Z',
        departureTime: '2025-12-30T18:00:00Z'
      };

      // Act
      const response = await request(app)
        .post('/api/vessel-visit-executions/VVE0000001/complete')
        .send(requestBody);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.actualUnberth).toBeDefined();
      expect(response.body.actualDeparture).toBeDefined();
      expect(response.body.status).toBe('COMPLETED');
    });
  });

  describe('Response Content Type', () => {
    /**
     * Test: API returns JSON content type
     */
    it('should return application/json content type', async () => {
      // Arrange
      mockVveRepo.findAll.mockResolvedValue([]);
      mockVveRepo.count.mockResolvedValue(0);

      // Act
      const response = await request(app)
        .get('/api/vessel-visit-executions');

      // Assert
      expect(response.headers['content-type']).toMatch(/application\/json/);
    });
  });

  describe('PATCH /api/vessel-visit-executions/:id/operations', () => {
    /**
     * Test: Update executed operations (US 4.1.9)
     * AC: The SPA must allow the operator to confirm or modify start/end times and resource usage.
     */
    it('should update executed operations and return 200', async () => {
      // Arrange
      const mockVve = new VesselVisitExecution({
        id: new VesselVisitExecutionId('VVE0000001'),
        vesselId: 'IMO1234567',
        actualArrival: new Date('2025-12-30T10:00:00Z'),
        author: 'user@test.com'
      });
      mockVveRepo.findById.mockResolvedValue(mockVve);
      mockVveRepo.update.mockImplementation(async (vve) => vve);

      const requestBody = {
        operatorId: 'user-123',
        operatorEmail: 'user@test.com',
        executedOperations: [
          {
            operationId: 'OP-001',
            cargoType: 'CONTAINER',
            quantity: 1,
            actualDuration: 3600,
            resourcesUsed: ['CRANE-1'],
            actualStart: '2025-12-30T10:00:00Z',
            actualEnd: '2025-12-30T11:00:00Z',
            status: 'COMPLETED'
          }
        ]
      };

      // Act
      const response = await request(app)
        .patch('/api/vessel-visit-executions/VVE0000001/operations')
        .send(requestBody);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.executedOperations).toHaveLength(1);
      expect(response.body.executedOperations[0].status).toBe('COMPLETED');
    });

    it('should sync operation status with Operation Plan', async () => {
      console.log('DEBUG TEST: OperationStatus:', OperationStatus);
      // Arrange
      const planId = new OperationPlanId('OPL0000001');
      const mockVve = new VesselVisitExecution({
        id: new VesselVisitExecutionId('VVE0000001'),
        vesselId: 'IMO1234567',
        actualArrival: new Date(),
        author: 'u1',
        operationPlanId: planId
      });

      // Mock Plan
      // Mock Plan (Use plain object to bypass domain validation)
      const mockPlan = {
        getId: jest.fn().mockReturnValue(planId),
        updateOperationStatus: jest.fn(),
        getOperations: jest.fn().mockReturnValue([{
          sequenceNumber: 1,
          containerIso: 'CONT-A',
          type: OperationType.LOADING,
          status: 'TO_START_NO_DELAY'
        }]),
        getOperationsSorted: jest.fn().mockReturnValue([{
          sequenceNumber: 1,
          containerIso: 'CONT-A',
          type: OperationType.LOADING,
          status: 'TO_START_NO_DELAY'
        }])
      } as unknown as OperationPlan;

      mockVveRepo.findById.mockResolvedValue(mockVve);
      mockVveRepo.update.mockImplementation(async (v) => v);

      mockOperationPlanRepo.findById.mockResolvedValue(mockPlan);
      mockOperationPlanRepo.update.mockImplementation(async (p) => p);

      const requestBody = {
        operatorId: 'user-123',
        operatorEmail: 'user@test.com',
        executedOperations: [
          {
            operationId: 'CONT-A', // ID matches containerIso
            cargoType: 'CONTAINER',
            quantity: 1,
            actualDuration: 3600,
            resourcesUsed: ['C1'],
            actualStart: new Date().toISOString(),
            actualEnd: new Date(Date.now() + 3600000).toISOString(),
            status: 'COMPLETED' // Should trigger sync to COMPLETE
          }
        ]
      };

      // Act
      const response = await request(app)
        .patch('/api/vessel-visit-executions/VVE0000001/operations')
        .send(requestBody);

      // Assert
      if (response.status !== 200) {
        console.log('DEBUG TEST: Response Error:', JSON.stringify(response.body, null, 2));
      }
      expect(response.status).toBe(200);

      // Verify Plan was fetched
      expect(mockOperationPlanRepo.findById).toHaveBeenCalled();

      // Verify Plan status update was triggered
      expect(mockPlan.updateOperationStatus).toHaveBeenCalledWith(1, OperationStatus.COMPLETE);

      // Verify Plan update was persisted
      expect(mockOperationPlanRepo.update).toHaveBeenCalledWith(mockPlan);
    });
  });

  describe('VVE ID Pattern Validation', () => {
    /**
     * Test: VVE ID pattern matches VVN ID pattern
     * AC: An automatic VVE identifier must be assigned, whose pattern is like VVN IDs
     */
    it('should generate VVE ID with same pattern as VVN IDs', async () => {
      // Arrange
      mockVveRepo.count.mockResolvedValue(0);
      mockVveRepo.save.mockImplementation(async (vve) => vve);

      const requestBody = {
        vesselId: 'IMO1234567',
        notificationId: 'VNF0000001',
        actualArrival: '2025-12-30T10:00:00Z'
      };

      // Act
      const response = await request(app)
        .post('/api/vessel-visit-executions')
        .send(requestBody);

      // Assert
      const vveId = response.body.id;
      const vnfIdPattern = /^VNF\d{7}$/;
      const vveIdPattern = /^VVE\d{7}$/;

      // VVE ID should have same structure as VNF ID (3 letter prefix + 7 digits)
      expect(vveId.length).toBe('VNF0000001'.length);
      expect(vveId).toMatch(vveIdPattern);
      expect(vveId.substring(3)).toMatch(/^\d{7}$/);
    });
  });
});
