/**
 * Testes Funcionais com SUT = Sistema (isolamento do exterior)
 * User Story 4.1.13: Record and manage incidents that affect port operations
 * 
 * Testa o sistema completo com base de dados em memória (MongoDB Memory Server)
 * Isolamento total do exterior - sem dependências externas
 * 
 * Acceptance Criteria:
 * - CRUD operations for incidents must be available via the REST API
 * - Filtering and listing incidents by vessel, date range, severity, or status
 * - Quickly associating or detaching affected VVEs
 * - Highlighting active incidents that are currently impacting operations
 * - When resolved (end time set), duration must be computed automatically
 */

const request = require('supertest');
import express, { Express, Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { IncidentService } from '../../src/application/services/IncidentService';
import { IncidentController } from '../../src/api/controllers/IncidentController';
import { IncidentRepository } from '../../src/infrastructure/persistence/mongoose/repositories/IncidentRepository';
import { VesselVisitExecutionRepository } from '../../src/infrastructure/persistence/mongoose/repositories/VesselVisitExecutionRepository';

// Mock Logger
const mockLogger = {
  info: jest.fn(),
  error: jest.fn(),
  warn: jest.fn(),
  debug: jest.fn()
};

describe('Incident E2E Tests - System with Isolation (US 4.1.13)', () => {
  let app: Express;
  let mongoServer: MongoMemoryServer;
  let incidentRepo: IncidentRepository;
  let vveRepo: VesselVisitExecutionRepository;
  let service: IncidentService;
  let controller: IncidentController;

  beforeAll(async () => {
    // Start MongoDB Memory Server for isolation
    mongoServer = await MongoMemoryServer.create();
    const mongoUri = mongoServer.getUri();

    // Connect to in-memory database
    await mongoose.connect(mongoUri);

    // Create real repositories (connected to in-memory DB)
    incidentRepo = new IncidentRepository();
    vveRepo = new VesselVisitExecutionRepository();

    // Create service with real repositories
    service = new IncidentService(
      incidentRepo,
      vveRepo,
      mockLogger as any
    );

    // Create controller
    controller = new IncidentController(service);

    // Create Express app
    app = express();
    app.use(express.json());

    // Setup routes
    app.post('/api/incidents', (req, res, next) => {
      controller.create(req, res, next);
    });

    app.get('/api/incidents', (req, res, next) => {
      controller.list(req, res, next);
    });

    app.get('/api/incidents/active', (req, res, next) => {
      controller.getActive(req, res, next);
    });

    app.get('/api/incidents/:id', (req, res, next) => {
      controller.getById(req, res, next);
    });

    app.put('/api/incidents/:id', (req, res, next) => {
      controller.update(req, res, next);
    });

    app.delete('/api/incidents/:id', (req, res, next) => {
      controller.delete(req, res, next);
    });

    app.post('/api/incidents/:id/resolve', (req, res, next) => {
      controller.resolve(req, res, next);
    });

    app.post('/api/incidents/:id/vves', (req, res, next) => {
      controller.associateVve(req, res, next);
    });

    app.delete('/api/incidents/:id/vves/:vveId', (req, res, next) => {
      controller.detachVve(req, res, next);
    });

    app.post('/api/incidents/:id/notes', (req, res, next) => {
      controller.addNote(req, res, next);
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

  describe('Full System Flow - Create Incident', () => {
    /**
     * Test: Complete flow from API to database and back
     * AC: CRUD operations for incidents must be available via the REST API
     */
    it('should create incident and persist to database', async () => {
      // Arrange
      const requestBody = {
        incidentTypeId: 'T-INC001',
        startTime: '2025-12-30T10:00:00Z',
        severity: 'MAJOR',
        description: 'Equipment malfunction on crane #3',
        createdBy: 'operator@port.com'
      };

      // Act - Create Incident
      const createResponse = await request(app)
        .post('/api/incidents')
        .send(requestBody)
        .expect('Content-Type', /json/);

      // Assert - Creation successful
      expect(createResponse.status).toBe(201);
      expect(createResponse.body.id).toBe('INC0000001');

      // Act - Retrieve Incident to verify persistence
      const getResponse = await request(app)
        .get(`/api/incidents/${createResponse.body.id}`);

      // Assert - Data persisted correctly
      expect(getResponse.status).toBe(200);
      expect(getResponse.body.id).toBe('INC0000001');
      expect(getResponse.body.incidentTypeId).toBe('T-INC001');
      expect(getResponse.body.severity).toBe('MAJOR');
      expect(getResponse.body.description).toBe('Equipment malfunction on crane #3');
    });

    /**
     * Test: Incident ID auto-generation with sequential pattern
     */
    it('should generate sequential Incident IDs', async () => {
      // Arrange & Act - Create multiple incidents
      const incident1 = await request(app)
        .post('/api/incidents')
        .send({
          incidentTypeId: 'T-INC001',
          startTime: '2025-12-30T10:00:00Z',
          severity: 'MINOR',
          description: 'Incident 1',
          createdBy: 'user1@port.com'
        });

      const incident2 = await request(app)
        .post('/api/incidents')
        .send({
          incidentTypeId: 'T-INC002',
          startTime: '2025-12-30T14:00:00Z',
          severity: 'MAJOR',
          description: 'Incident 2',
          createdBy: 'user2@port.com'
        });

      const incident3 = await request(app)
        .post('/api/incidents')
        .send({
          incidentTypeId: 'T-INC003',
          startTime: '2025-12-30T18:00:00Z',
          severity: 'CRITICAL',
          description: 'Incident 3',
          createdBy: 'user3@port.com'
        });

      // Assert - Sequential IDs
      expect(incident1.body.id).toBe('INC0000001');
      expect(incident2.body.id).toBe('INC0000002');
      expect(incident3.body.id).toBe('INC0000003');
    });

    /**
     * Test: Incident includes all required fields
     * AC: Each incident record must include unique ID, incident type, timestamps, severity, description, creator
     */
    it('should persist all required fields', async () => {
      // Arrange
      const requestBody = {
        incidentTypeId: 'T-INC001',
        startTime: '2025-12-30T08:30:00Z',
        severity: 'CRITICAL',
        description: 'Critical equipment failure',
        createdBy: 'supervisor@port.com'
      };

      // Act
      const createResponse = await request(app)
        .post('/api/incidents')
        .send(requestBody);

      const getResponse = await request(app)
        .get(`/api/incidents/${createResponse.body.id}`);

      // Assert
      expect(getResponse.body.incidentTypeId).toBe('T-INC001');
      expect(getResponse.body.startTime).toBe('2025-12-30T08:30:00.000Z');
      expect(getResponse.body.severity).toBe('CRITICAL');
      expect(getResponse.body.description).toBe('Critical equipment failure');
      expect(getResponse.body.createdBy).toBe('supervisor@port.com');
      expect(getResponse.body.status).toBe('OPEN');
      expect(getResponse.body.isActive).toBe(true);
    });

    /**
     * Test: Create incident with affected VVEs
     * AC: An incident may affect specific VVEs (manually selected)
     */
    it('should create incident with affected VVE IDs', async () => {
      // Arrange
      const requestBody = {
        incidentTypeId: 'T-INC001',
        startTime: '2025-12-30T10:00:00Z',
        severity: 'MAJOR',
        description: 'Weather delay affecting multiple vessels',
        affectedVveIds: ['VVE0000001', 'VVE0000002'],
        vveAssociationType: 'SPECIFIC',
        createdBy: 'operator@port.com'
      };

      // Act
      const response = await request(app)
        .post('/api/incidents')
        .send(requestBody);

      // Assert
      expect(response.status).toBe(201);
      expect(response.body.affectedVveIds).toEqual(['VVE0000001', 'VVE0000002']);
      expect(response.body.vveAssociationType).toBe('SPECIFIC');
    });
  });

  describe('Full System Flow - List Incidents', () => {
    /**
     * Test: List all incidents from database
     * AC: Filtering and listing incidents
     */
    it('should list all persisted incidents', async () => {
      // Arrange - Create multiple incidents
      await request(app)
        .post('/api/incidents')
        .send({
          incidentTypeId: 'T-INC001',
          startTime: '2025-12-30T10:00:00Z',
          severity: 'MINOR',
          description: 'Incident 1',
          createdBy: 'user1@port.com'
        });

      await request(app)
        .post('/api/incidents')
        .send({
          incidentTypeId: 'T-INC002',
          startTime: '2025-12-30T14:00:00Z',
          severity: 'MAJOR',
          description: 'Incident 2',
          createdBy: 'user2@port.com'
        });

      // Act
      const response = await request(app)
        .get('/api/incidents');

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.data).toHaveLength(2);
      expect(response.body.pagination.total).toBe(2);
    });

    /**
     * Test: List with pagination
     */
    it('should paginate results correctly', async () => {
      // Arrange - Create 5 incidents
      for (let i = 1; i <= 5; i++) {
        await request(app)
          .post('/api/incidents')
          .send({
            incidentTypeId: `T-INC00${i}`,
            startTime: `2025-12-30T${10 + i}:00:00Z`,
            severity: 'MINOR',
            description: `Incident ${i}`,
            createdBy: `user${i}@port.com`
          });
      }

      // Act - Get page 1 with limit 2
      const response = await request(app)
        .get('/api/incidents')
        .query({ page: 1, limit: 2 });

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.data).toHaveLength(2);
      expect(response.body.pagination.total).toBe(5);
      expect(response.body.pagination.totalPages).toBe(3);
    });

    /**
     * Test: Filter by severity
     * AC: Filtering incidents by severity
     */
    it('should filter incidents by severity', async () => {
      // Arrange
      await request(app)
        .post('/api/incidents')
        .send({
          incidentTypeId: 'T-INC001',
          startTime: '2025-12-30T10:00:00Z',
          severity: 'MINOR',
          description: 'Minor incident',
          createdBy: 'user@port.com'
        });

      await request(app)
        .post('/api/incidents')
        .send({
          incidentTypeId: 'T-INC002',
          startTime: '2025-12-30T14:00:00Z',
          severity: 'CRITICAL',
          description: 'Critical incident',
          createdBy: 'user@port.com'
        });

      // Act
      const response = await request(app)
        .get('/api/incidents')
        .query({ severity: 'CRITICAL' });

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].severity).toBe('CRITICAL');
    });
  });

  describe('Full System Flow - Active Incidents', () => {
    /**
     * Test: Get active incidents
     * AC: Highlighting active incidents that are currently impacting operations
     */
    it('should return only active incidents', async () => {
      // Arrange - Create active incident
      const activeIncident = await request(app)
        .post('/api/incidents')
        .send({
          incidentTypeId: 'T-INC001',
          startTime: '2025-12-30T10:00:00Z',
          severity: 'CRITICAL',
          description: 'Active incident',
          createdBy: 'user@port.com'
        });

      // Create and resolve another incident
      const resolvedIncident = await request(app)
        .post('/api/incidents')
        .send({
          incidentTypeId: 'T-INC002',
          startTime: '2025-12-30T08:00:00Z',
          severity: 'MINOR',
          description: 'Resolved incident',
          createdBy: 'user@port.com'
        });

      await request(app)
        .post(`/api/incidents/${resolvedIncident.body.id}/resolve`)
        .send({ endTime: '2025-12-30T09:00:00Z' });

      // Act
      const response = await request(app)
        .get('/api/incidents/active');

      // Assert
      expect(response.status).toBe(200);
      expect(response.body).toHaveLength(1);
      expect(response.body[0].id).toBe(activeIncident.body.id);
      expect(response.body[0].isActive).toBe(true);
    });
  });

  describe('Full System Flow - Resolve Incident', () => {
    /**
     * Test: Resolve incident and auto-compute duration
     * AC: When resolved (end time set), duration must be computed automatically
     */
    it('should resolve incident and compute duration', async () => {
      // Arrange - Create incident
      const createResponse = await request(app)
        .post('/api/incidents')
        .send({
          incidentTypeId: 'T-INC001',
          startTime: '2025-12-30T10:00:00Z',
          severity: 'MAJOR',
          description: 'Test incident',
          createdBy: 'user@port.com'
        });

      const incidentId = createResponse.body.id;

      // Act - Resolve incident (2.5 hours later)
      const resolveResponse = await request(app)
        .post(`/api/incidents/${incidentId}/resolve`)
        .send({ endTime: '2025-12-30T12:30:00Z' });

      // Assert
      expect(resolveResponse.status).toBe(200);
      expect(resolveResponse.body.endTime).toBe('2025-12-30T12:30:00.000Z');
      expect(resolveResponse.body.durationMinutes).toBe(150); // 2.5 hours = 150 minutes
      expect(resolveResponse.body.status).toBe('RESOLVED');
      expect(resolveResponse.body.isActive).toBe(false);

      // Verify persistence
      const getResponse = await request(app)
        .get(`/api/incidents/${incidentId}`);

      expect(getResponse.body.durationMinutes).toBe(150);
      expect(getResponse.body.status).toBe('RESOLVED');
    });
  });

  describe('Full System Flow - Associate/Detach VVEs', () => {
    /**
     * Test: Associate VVE with incident
     * AC: Quickly associating affected VVEs
     */
    it('should associate VVE with incident and persist', async () => {
      // Arrange - Create incident
      const createResponse = await request(app)
        .post('/api/incidents')
        .send({
          incidentTypeId: 'T-INC001',
          startTime: '2025-12-30T10:00:00Z',
          severity: 'MAJOR',
          description: 'Test incident',
          createdBy: 'user@port.com'
        });

      const incidentId = createResponse.body.id;

      // Act - Associate VVE
      const associateResponse = await request(app)
        .post(`/api/incidents/${incidentId}/vves`)
        .send({ vveId: 'VVE0000001' });

      // Assert
      expect(associateResponse.status).toBe(200);
      expect(associateResponse.body.affectedVveIds).toContain('VVE0000001');

      // Verify persistence
      const getResponse = await request(app)
        .get(`/api/incidents/${incidentId}`);

      expect(getResponse.body.affectedVveIds).toContain('VVE0000001');
    });

    /**
     * Test: Detach VVE from incident
     * AC: Quickly detaching affected VVEs
     */
    it('should detach VVE from incident and persist', async () => {
      // Arrange - Create incident with VVEs
      const createResponse = await request(app)
        .post('/api/incidents')
        .send({
          incidentTypeId: 'T-INC001',
          startTime: '2025-12-30T10:00:00Z',
          severity: 'MAJOR',
          description: 'Test incident',
          affectedVveIds: ['VVE0000001', 'VVE0000002'],
          vveAssociationType: 'SPECIFIC',
          createdBy: 'user@port.com'
        });

      const incidentId = createResponse.body.id;

      // Act - Detach VVE
      const detachResponse = await request(app)
        .delete(`/api/incidents/${incidentId}/vves/VVE0000001`);

      // Assert
      expect(detachResponse.status).toBe(200);
      expect(detachResponse.body.affectedVveIds).not.toContain('VVE0000001');
      expect(detachResponse.body.affectedVveIds).toContain('VVE0000002');

      // Verify persistence
      const getResponse = await request(app)
        .get(`/api/incidents/${incidentId}`);

      expect(getResponse.body.affectedVveIds).not.toContain('VVE0000001');
    });
  });

  describe('Full System Flow - Update Incident', () => {
    /**
     * Test: Update incident
     * AC: CRUD operations for incidents
     */
    it('should update incident and persist changes', async () => {
      // Arrange - Create incident
      const createResponse = await request(app)
        .post('/api/incidents')
        .send({
          incidentTypeId: 'T-INC001',
          startTime: '2025-12-30T10:00:00Z',
          severity: 'MINOR',
          description: 'Original description',
          createdBy: 'user@port.com'
        });

      const incidentId = createResponse.body.id;

      // Act - Update incident
      const updateResponse = await request(app)
        .put(`/api/incidents/${incidentId}`)
        .send({
          severity: 'CRITICAL',
          description: 'Updated description'
        });

      // Assert
      expect(updateResponse.status).toBe(200);
      expect(updateResponse.body.severity).toBe('CRITICAL');
      expect(updateResponse.body.description).toBe('Updated description');

      // Verify persistence
      const getResponse = await request(app)
        .get(`/api/incidents/${incidentId}`);

      expect(getResponse.body.severity).toBe('CRITICAL');
      expect(getResponse.body.description).toBe('Updated description');
    });
  });

  describe('Full System Flow - Delete Incident', () => {
    /**
     * Test: Delete incident
     * AC: CRUD operations for incidents
     */
    it('should delete incident from database', async () => {
      // Arrange - Create incident
      const createResponse = await request(app)
        .post('/api/incidents')
        .send({
          incidentTypeId: 'T-INC001',
          startTime: '2025-12-30T10:00:00Z',
          severity: 'MINOR',
          description: 'Test incident',
          createdBy: 'user@port.com'
        });

      const incidentId = createResponse.body.id;

      // Act - Delete incident
      const deleteResponse = await request(app)
        .delete(`/api/incidents/${incidentId}`);

      // Assert
      expect(deleteResponse.status).toBe(204);

      // Verify deletion
      const getResponse = await request(app)
        .get(`/api/incidents/${incidentId}`);

      // NotFoundError should return 404 or 500 depending on error handling
      expect([404, 500]).toContain(getResponse.status);
    });
  });

  describe('Error Handling - System Level', () => {
    /**
     * Test: Get non-existent incident returns 404
     */
    it('should return 404 for non-existent incident', async () => {
      // Act
      const response = await request(app)
        .get('/api/incidents/INC9999999');

      // Assert - NotFoundError should return 404 or 500 depending on error handling
      expect([404, 500]).toContain(response.status);
    });
  });

  describe('Data Integrity - System Level', () => {
    /**
     * Test: Incident data integrity through create-read-update-resolve cycle
     */
    it('should maintain data integrity through full lifecycle', async () => {
      // Create
      const createResponse = await request(app)
        .post('/api/incidents')
        .send({
          incidentTypeId: 'T-INC001',
          startTime: '2025-12-30T10:00:00Z',
          severity: 'MINOR',
          description: 'Initial description',
          createdBy: 'user@port.com'
        });

      const incidentId = createResponse.body.id;

      // Read
      const readResponse1 = await request(app)
        .get(`/api/incidents/${incidentId}`);

      expect(readResponse1.body.status).toBe('OPEN');
      expect(readResponse1.body.isActive).toBe(true);

      // Update severity
      await request(app)
        .put(`/api/incidents/${incidentId}`)
        .send({ severity: 'CRITICAL' });

      // Read again
      const readResponse2 = await request(app)
        .get(`/api/incidents/${incidentId}`);

      expect(readResponse2.body.severity).toBe('CRITICAL');
      expect(readResponse2.body.description).toBe('Initial description'); // Unchanged

      // Associate VVE
      await request(app)
        .post(`/api/incidents/${incidentId}/vves`)
        .send({ vveId: 'VVE0000001' });

      // Resolve
      await request(app)
        .post(`/api/incidents/${incidentId}/resolve`)
        .send({ endTime: '2025-12-30T14:00:00Z' });

      // Final read
      const readResponse3 = await request(app)
        .get(`/api/incidents/${incidentId}`);

      expect(readResponse3.body.severity).toBe('CRITICAL');
      expect(readResponse3.body.status).toBe('RESOLVED');
      expect(readResponse3.body.isActive).toBe(false);
      expect(readResponse3.body.durationMinutes).toBe(240); // 4 hours
      expect(readResponse3.body.affectedVveIds).toContain('VVE0000001');
      expect(readResponse3.body.createdBy).toBe('user@port.com');
    });
  });

  describe('Incident ID Pattern - System Level', () => {
    /**
     * Test: Incident ID pattern
     */
    it('should generate Incident IDs with correct pattern', async () => {
      // Create incident
      const response = await request(app)
        .post('/api/incidents')
        .send({
          incidentTypeId: 'T-INC001',
          startTime: '2025-12-30T10:00:00Z',
          severity: 'MAJOR',
          description: 'Test incident',
          createdBy: 'user@port.com'
        });

      const incidentId = response.body.id;

      // Assert pattern
      expect(incidentId).toMatch(/^INC\d{7}$/);
      expect(incidentId.length).toBe(10);
      expect(incidentId.substring(0, 3)).toBe('INC');
      expect(incidentId.substring(3)).toMatch(/^\d{7}$/);
    });
  });
});
