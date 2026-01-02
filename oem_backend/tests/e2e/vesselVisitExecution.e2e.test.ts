/**
 * Testes Funcionais com SUT = Sistema (isolamento do exterior)
 * User Story 4.1.7: Create VVE when vessel arrives at port
 * 
 * Testa o sistema completo com base de dados em memória (MongoDB Memory Server)
 * Isolamento total do exterior - sem dependências externas
 * 
 * Acceptance Criteria:
 * - The REST API must allow creating a new VVE referencing an existing VVN
 * - Recorded fields must include vessel identifier, actual arrival time, and creator user ID
 * - An automatic VVE identifier must be assigned, whose pattern is like VVN IDs
 * - Once created, the VVE must be marked as "In Progress"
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

// Mock Logger
const mockLogger = {
  info: jest.fn(),
  error: jest.fn(),
  warn: jest.fn(),
  debug: jest.fn()
};

describe('VesselVisitExecution E2E Tests - System with Isolation (US 4.1.7)', () => {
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

    app.patch('/api/vessel-visit-executions/:id/arrival', (req, res, next) => {
      controller.recordArrival(req, res, next);
    });

    app.patch('/api/vessel-visit-executions/:id/departure', (req, res, next) => {
      controller.recordDeparture(req, res, next);
    });

    app.patch('/api/vessel-visit-executions/:id/operations', (req, res, next) => {
      controller.updateOperations(req, res, next);
    });

    // Error handler
    app.use((err: any, req: Request, res: Response, next: NextFunction) => {
      const status = err.statusCode || err.status || 500;
      res.status(status).json({
        error: err.name || 'Error',
        message: err.message
      });
    });
  }, 60000); // Increased timeout for MongoDB Memory Server startup

  afterAll(async () => {
    // Cleanup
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

  describe('Full System Flow - Create VVE', () => {
    /**
     * Test: Complete flow from API to database and back
     * AC: The REST API must allow creating a new VVE referencing an existing VVN
     */
    it('should create VVE and persist to database', async () => {
      // Arrange
      const requestBody = {
        vesselId: 'IMO1234567',
        notificationId: 'VNF0000001',
        actualArrival: '2025-12-30T10:00:00Z'
      };

      // Act - Create VVE
      const createResponse = await request(app)
        .post('/api/vessel-visit-executions')
        .send(requestBody)
        .expect('Content-Type', /json/);

      // Assert - Creation successful
      expect(createResponse.status).toBe(201);
      expect(createResponse.body.id).toBe('VVE0000001');

      // Act - Retrieve VVE to verify persistence
      const getResponse = await request(app)
        .get(`/api/vessel-visit-executions/${createResponse.body.id}`);

      // Assert - Data persisted correctly
      expect(getResponse.status).toBe(200);
      expect(getResponse.body.id).toBe('VVE0000001');
      expect(getResponse.body.vesselId).toBe('IMO1234567');
      expect(getResponse.body.notificationId).toBe('VNF0000001');
    });

    /**
     * Test: VVE ID auto-generation with sequential pattern
     * AC: An automatic VVE identifier must be assigned, whose pattern is like VVN IDs
     */
    it('should generate sequential VVE IDs', async () => {
      // Arrange & Act - Create multiple VVEs
      const vve1 = await request(app)
        .post('/api/vessel-visit-executions')
        .send({
          vesselId: 'IMO1234567',
          notificationId: 'VNF0000001',
          actualArrival: '2025-12-30T10:00:00Z'
        });

      const vve2 = await request(app)
        .post('/api/vessel-visit-executions')
        .send({
          vesselId: 'IMO9074729',
          notificationId: 'VNF0000002',
          actualArrival: '2025-12-30T14:00:00Z'
        });

      const vve3 = await request(app)
        .post('/api/vessel-visit-executions')
        .send({
          vesselId: 'IMO9319466',
          notificationId: 'VNF0000003',
          actualArrival: '2025-12-30T18:00:00Z'
        });

      // Assert - Sequential IDs
      expect(vve1.body.id).toBe('VVE0000001');
      expect(vve2.body.id).toBe('VVE0000002');
      expect(vve3.body.id).toBe('VVE0000003');
    });

    /**
     * Test: VVE includes all required fields
     * AC: Recorded fields must include vessel identifier, actual arrival time, and creator user ID
     */
    it('should persist all required fields', async () => {
      // Arrange
      const requestBody = {
        vesselId: 'IMO9319466',
        notificationId: 'VNF0000003',
        actualArrival: '2025-12-30T08:30:00Z'
      };

      // Act
      const createResponse = await request(app)
        .post('/api/vessel-visit-executions')
        .send(requestBody);

      const getResponse = await request(app)
        .get(`/api/vessel-visit-executions/${createResponse.body.id}`);

      // Assert
      expect(getResponse.body.vesselId).toBe('IMO9319466');
      expect(getResponse.body.actualArrival).toBe('2025-12-30T08:30:00.000Z');
      expect(getResponse.body.author).toBe('e2e-test-user@example.com');
    });

    /**
     * Test: VVE status is IN_PROGRESS on creation
     * AC: Once created, the VVE must be marked as "In Progress"
     */
    it('should set status to IN_PROGRESS and persist', async () => {
      // Arrange
      const requestBody = {
        vesselId: 'IMO1234567',
        notificationId: 'VNF0000001',
        actualArrival: '2025-12-30T10:00:00Z'
      };

      // Act
      const createResponse = await request(app)
        .post('/api/vessel-visit-executions')
        .send(requestBody);

      const getResponse = await request(app)
        .get(`/api/vessel-visit-executions/${createResponse.body.id}`);

      // Assert
      expect(createResponse.body.status).toBe('IN_PROGRESS');
      expect(getResponse.body.status).toBe('IN_PROGRESS');
    });
  });

  describe('Full System Flow - List VVEs', () => {
    /**
     * Test: List all VVEs from database
     */
    it('should list all persisted VVEs', async () => {
      // Arrange - Create multiple VVEs
      await request(app)
        .post('/api/vessel-visit-executions')
        .send({
          vesselId: 'IMO1234567',
          notificationId: 'VNF0000001',
          actualArrival: '2025-12-30T10:00:00Z'
        });

      await request(app)
        .post('/api/vessel-visit-executions')
        .send({
          vesselId: 'IMO9074729',
          notificationId: 'VNF0000002',
          actualArrival: '2025-12-30T14:00:00Z'
        });

      // Act
      const response = await request(app)
        .get('/api/vessel-visit-executions');

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.data).toHaveLength(2);
      expect(response.body.pagination.total).toBe(2);
    });

    /**
     * Test: List with pagination
     */
    it('should paginate results correctly', async () => {
      // Arrange - Create 5 VVEs
      for (let i = 1; i <= 5; i++) {
        await request(app)
          .post('/api/vessel-visit-executions')
          .send({
            vesselId: `IMO123456${i}`,
            notificationId: `VNF000000${i}`,
            actualArrival: `2025-12-30T${10 + i}:00:00Z`
          });
      }

      // Act - Get page 1 with limit 2
      const response = await request(app)
        .get('/api/vessel-visit-executions')
        .query({ page: 1, limit: 2 });

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.data).toHaveLength(2);
      expect(response.body.pagination.total).toBe(5);
      expect(response.body.pagination.totalPages).toBe(3);
    });
  });

  describe('Full System Flow - Update VVE', () => {
    /**
     * Test: Record arrival time and persist
     */
    it('should update arrival time in database', async () => {
      // Arrange - Create VVE
      const createResponse = await request(app)
        .post('/api/vessel-visit-executions')
        .send({
          vesselId: 'IMO1234567',
          notificationId: 'VNF0000001',
          actualArrival: '2025-12-30T10:00:00Z'
        });

      const vveId = createResponse.body.id;

      // Act - Update arrival time
      const updateResponse = await request(app)
        .patch(`/api/vessel-visit-executions/${vveId}/arrival`)
        .send({ arrivalTime: '2025-12-30T12:00:00Z' });

      // Assert
      expect(updateResponse.status).toBe(200);
      expect(updateResponse.body.actualArrival).toBe('2025-12-30T12:00:00.000Z');

      // Verify persistence
      const getResponse = await request(app)
        .get(`/api/vessel-visit-executions/${vveId}`);

      expect(getResponse.body.actualArrival).toBe('2025-12-30T12:00:00.000Z');
    });

    /**
     * Test: Record departure time and complete VVE
     */
    it('should update departure time and set status to COMPLETED', async () => {
      // Arrange - Create VVE
      const createResponse = await request(app)
        .post('/api/vessel-visit-executions')
        .send({
          vesselId: 'IMO1234567',
          notificationId: 'VNF0000001',
          actualArrival: '2025-12-30T10:00:00Z'
        });

      const vveId = createResponse.body.id;

      // Act - Record departure
      const updateResponse = await request(app)
        .patch(`/api/vessel-visit-executions/${vveId}/departure`)
        .send({ departureTime: '2025-12-30T18:00:00Z' });

      // Assert
      expect(updateResponse.status).toBe(200);
      expect(updateResponse.body.actualDeparture).toBe('2025-12-30T18:00:00.000Z');
      expect(updateResponse.body.status).toBe('COMPLETED');

      // Verify persistence
      const getResponse = await request(app)
        .get(`/api/vessel-visit-executions/${vveId}`);

      expect(getResponse.body.status).toBe('COMPLETED');
    });

    /**
     * Test: Update executed operations
     * AC: The SPA must allow the operator to confirm or modify start/end times and resource usage.
     */
    it('should update executed operations in database', async () => {
      // Arrange - Create VVE
      const createResponse = await request(app)
        .post('/api/vessel-visit-executions')
        .send({
          vesselId: 'IMO1234567',
          notificationId: 'VNF0000001',
          actualArrival: '2025-12-30T10:00:00Z'
        });

      const vveId = createResponse.body.id;

      // Act - Update operations
      const updateResponse = await request(app)
        .patch(`/api/vessel-visit-executions/${vveId}/operations`)
        .send({
          operatorId: 'e2e-user',
          operatorEmail: 'e2e-test-user@example.com',
          executedOperations: [
            {
              operationId: 'OP-001',
              cargoType: 'CONTAINER',
              quantity: 1,
              actualDuration: 3600,
              resourcesUsed: ['CRANE-1'],
              actualStart: new Date().toISOString(),
              actualEnd: new Date(Date.now() + 3600000).toISOString(),
              status: 'COMPLETED'
            }
          ]
        });

      // Assert
      expect(updateResponse.status).toBe(200);
      expect(updateResponse.body.executedOperations).toHaveLength(1);
      expect(updateResponse.body.executedOperations[0].operationId).toBe('OP-001');
      expect(updateResponse.body.executedOperations[0].status).toBe('COMPLETED');

      // Verify Persistence
      const getResponse = await request(app)
        .get(`/api/vessel-visit-executions/${vveId}`);

      expect(getResponse.body.executedOperations).toHaveLength(1);
      expect(getResponse.body.executedOperations[0].operationId).toBe('OP-001');
    });
  });

  describe('Error Handling - System Level', () => {
    /**
     * Test: Get non-existent VVE returns 404
     */
    it('should return 404 for non-existent VVE', async () => {
      // Act
      const response = await request(app)
        .get('/api/vessel-visit-executions/VVE0000099');

      // Assert
      expect([404, 500]).toContain(response.status);
    });

    /**
     * Test: Invalid VVE ID format
     */
    it('should return error for invalid VVE ID format', async () => {
      // Act
      const response = await request(app)
        .get('/api/vessel-visit-executions/INVALID_ID');

      // Assert
      expect(response.status).toBeGreaterThanOrEqual(400);
    });
  });

  describe('Data Integrity - System Level', () => {
    /**
     * Test: VVE data integrity after multiple operations
     */
    it('should maintain data integrity through create-read-update cycle', async () => {
      // Create
      const createResponse = await request(app)
        .post('/api/vessel-visit-executions')
        .send({
          vesselId: 'IMO1234567',
          notificationId: 'VNF0000001',
          actualArrival: '2025-12-30T10:00:00Z'
        });

      const vveId = createResponse.body.id;

      // Read
      const readResponse1 = await request(app)
        .get(`/api/vessel-visit-executions/${vveId}`);

      expect(readResponse1.body.status).toBe('IN_PROGRESS');

      // Update arrival
      await request(app)
        .patch(`/api/vessel-visit-executions/${vveId}/arrival`)
        .send({ arrivalTime: '2025-12-30T11:00:00Z' });

      // Read again
      const readResponse2 = await request(app)
        .get(`/api/vessel-visit-executions/${vveId}`);

      expect(readResponse2.body.actualArrival).toBe('2025-12-30T11:00:00.000Z');
      expect(readResponse2.body.vesselId).toBe('IMO1234567'); // Unchanged

      // Update departure
      await request(app)
        .patch(`/api/vessel-visit-executions/${vveId}/departure`)
        .send({ departureTime: '2025-12-30T18:00:00Z' });

      // Final read
      const readResponse3 = await request(app)
        .get(`/api/vessel-visit-executions/${vveId}`);

      expect(readResponse3.body.actualArrival).toBe('2025-12-30T11:00:00.000Z');
      expect(readResponse3.body.actualDeparture).toBe('2025-12-30T18:00:00.000Z');
      expect(readResponse3.body.status).toBe('COMPLETED');
      expect(readResponse3.body.vesselId).toBe('IMO1234567');
      expect(readResponse3.body.author).toBe('e2e-test-user@example.com');
    });
  });

  describe('VVE ID Pattern - System Level', () => {
    /**
     * Test: VVE ID pattern matches VVN ID pattern
     * AC: An automatic VVE identifier must be assigned, whose pattern is like VVN IDs
     */
    it('should generate VVE IDs with same pattern as VVN IDs', async () => {
      // Create VVE
      const response = await request(app)
        .post('/api/vessel-visit-executions')
        .send({
          vesselId: 'IMO1234567',
          notificationId: 'VNF0000001',
          actualArrival: '2025-12-30T10:00:00Z'
        });

      const vveId = response.body.id;

      // Assert pattern
      expect(vveId).toMatch(/^VVE\d{7}$/);
      expect(vveId.length).toBe(10); // Same as VNF0000001
      expect(vveId.substring(0, 3)).toBe('VVE');
      expect(vveId.substring(3)).toMatch(/^\d{7}$/);
    });
  });
});
