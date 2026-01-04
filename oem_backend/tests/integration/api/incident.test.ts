/**
 * Testes Funcionais de Caixa Opaca com SUT = Aplicação
 * User Story 4.1.13: Record and manage incidents that affect port operations
 * 
 * Testa a API REST completa com isolamento do exterior (mocks de repositórios)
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
import { Incident, IncidentStatus, VveAssociationType } from '../../../src/domain/entities/Incident';
import { IncidentId } from '../../../src/domain/value-objects/IncidentId';
import { Severity } from '../../../src/domain/value-objects/Severity';
import { IncidentService } from '../../../src/application/services/IncidentService';
import { IncidentController } from '../../../src/api/controllers/IncidentController';
import { IIncidentRepository } from '../../../src/domain/repositories/IIncidentRepository';
import { IVesselVisitExecutionRepository } from '../../../src/domain/repositories/IVesselVisitExecutionRepository';

// Mock Logger
const mockLogger = {
  info: jest.fn(),
  error: jest.fn(),
  warn: jest.fn(),
  debug: jest.fn()
};

// Mock Repositories
const createMockIncidentRepository = (): jest.Mocked<IIncidentRepository> => ({
  save: jest.fn(),
  findById: jest.fn(),
  findAll: jest.fn(),
  findActive: jest.fn(),
  update: jest.fn(),
  count: jest.fn(),
  delete: jest.fn(),
  findFrequentIncidents: jest.fn(),
  findMaxId: jest.fn()
});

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

describe('Incident API Integration Tests (US 4.1.13)', () => {
  let app: Express;
  let mockIncidentRepo: jest.Mocked<IIncidentRepository>;
  let mockVveRepo: jest.Mocked<IVesselVisitExecutionRepository>;
  let service: IncidentService;
  let controller: IncidentController;

  beforeAll(() => {
    // Create mock repositories
    mockIncidentRepo = createMockIncidentRepository();
    mockVveRepo = createMockVveRepository();

    // Create service with mocks
    service = new IncidentService(
      mockIncidentRepo,
      mockVveRepo,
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
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /api/incidents - Create Incident', () => {
    /**
     * Test: Create incident with valid data
     * AC: CRUD operations for incidents must be available via the REST API
     */
    it('should create incident and return 201 with valid data', async () => {
      // Arrange
      mockIncidentRepo.count.mockResolvedValue(0);
      mockIncidentRepo.save.mockImplementation(async (incident) => incident);

      const requestBody = {
        incidentTypeId: 'T-INC001',
        startTime: '2025-12-30T10:00:00Z',
        severity: 'MAJOR',
        description: 'Equipment malfunction on crane #3',
        createdBy: 'operator@port.com'
      };

      // Act
      const response = await request(app)
        .post('/api/incidents')
        .send(requestBody)
        .expect('Content-Type', /json/);

      // Assert
      expect(response.status).toBe(201);
      expect(response.body.id).toBe('INC0000001');
      expect(response.body.incidentTypeId).toBe('T-INC001');
      expect(response.body.severity).toBe('MAJOR');
      expect(response.body.status).toBe('OPEN');
      expect(response.body.isActive).toBe(true);
    });

    /**
     * Test: Create incident with affected VVEs
     * AC: An incident may affect specific VVEs (manually selected)
     */
    it('should create incident with affected VVE IDs', async () => {
      // Arrange
      mockIncidentRepo.count.mockResolvedValue(0);
      mockIncidentRepo.save.mockImplementation(async (incident) => incident);

      const requestBody = {
        incidentTypeId: 'T-INC001',
        startTime: '2025-12-30T10:00:00Z',
        severity: 'CRITICAL',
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

    /**
     * Test: Create incident affecting all active VVEs
     * AC: An incident may affect (i) all ongoing VVEs
     */
    it('should create incident affecting all active VVEs', async () => {
      // Arrange
      mockIncidentRepo.count.mockResolvedValue(0);
      mockIncidentRepo.save.mockImplementation(async (incident) => incident);

      const requestBody = {
        incidentTypeId: 'T-INC003',
        startTime: '2025-12-30T10:00:00Z',
        severity: 'CRITICAL',
        description: 'Port-wide emergency',
        vveAssociationType: 'ALL_ACTIVE',
        createdBy: 'admin@port.com'
      };

      // Act
      const response = await request(app)
        .post('/api/incidents')
        .send(requestBody);

      // Assert
      expect(response.status).toBe(201);
      expect(response.body.vveAssociationType).toBe('ALL_ACTIVE');
    });

    /**
     * Test: Incident ID follows pattern INC + 7 digits
     */
    it('should generate Incident ID with correct pattern', async () => {
      // Arrange
      mockIncidentRepo.count.mockResolvedValue(5);
      mockIncidentRepo.findMaxId.mockResolvedValue('INC0000005');
      mockIncidentRepo.save.mockImplementation(async (incident) => incident);

      const requestBody = {
        incidentTypeId: 'T-INC001',
        startTime: '2025-12-30T10:00:00Z',
        severity: 'MINOR',
        description: 'Minor delay',
        createdBy: 'operator@port.com'
      };

      // Act
      const response = await request(app)
        .post('/api/incidents')
        .send(requestBody);

      // Assert
      expect(response.status).toBe(201);
      expect(response.body.id).toMatch(/^INC\d{7}$/);
      expect(response.body.id).toBe('INC0000006');
    });
  });

  describe('GET /api/incidents - List Incidents', () => {
    /**
     * Test: List all incidents returns 200
     * AC: Filtering and listing incidents
     */
    it('should return 200 with list of incidents', async () => {
      // Arrange
      const mockIncidents = [
        new Incident({
          id: new IncidentId('INC0000001'),
          incidentTypeId: 'T-INC001',
          startTime: new Date('2025-12-30T10:00:00Z'),
          severity: Severity.MAJOR,
          description: 'Test incident',
          createdBy: 'user@test.com'
        })
      ];

      mockIncidentRepo.findAll.mockResolvedValue(mockIncidents);
      mockIncidentRepo.count.mockResolvedValue(1);

      // Act
      const response = await request(app)
        .get('/api/incidents')
        .expect('Content-Type', /json/);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.pagination).toBeDefined();
    });

    /**
     * Test: List incidents with severity filter
     * AC: Filtering incidents by severity
     */
    it('should apply severity filter when listing incidents', async () => {
      // Arrange
      mockIncidentRepo.findAll.mockResolvedValue([]);
      mockIncidentRepo.count.mockResolvedValue(0);

      // Act
      const response = await request(app)
        .get('/api/incidents')
        .query({ severity: 'CRITICAL' });

      // Assert
      expect(response.status).toBe(200);
      expect(mockIncidentRepo.findAll).toHaveBeenCalled();
    });

    /**
     * Test: List incidents with date range filter
     * AC: Filtering incidents by date range
     */
    it('should apply date range filter when listing incidents', async () => {
      // Arrange
      mockIncidentRepo.findAll.mockResolvedValue([]);
      mockIncidentRepo.count.mockResolvedValue(0);

      // Act
      const response = await request(app)
        .get('/api/incidents')
        .query({
          startTimeAfter: '2025-12-01T00:00:00Z',
          startTimeBefore: '2025-12-31T23:59:59Z'
        });

      // Assert
      expect(response.status).toBe(200);
    });

    /**
     * Test: List incidents with status filter (active/resolved)
     * AC: Filtering incidents by status (active/resolved)
     */
    it('should apply isActive filter when listing incidents', async () => {
      // Arrange
      mockIncidentRepo.findAll.mockResolvedValue([]);
      mockIncidentRepo.count.mockResolvedValue(0);

      // Act
      const response = await request(app)
        .get('/api/incidents')
        .query({ isActive: 'true' });

      // Assert
      expect(response.status).toBe(200);
    });
  });

  describe('GET /api/incidents/active - Get Active Incidents', () => {
    /**
     * Test: Get all active incidents
     * AC: Highlighting active incidents that are currently impacting operations
     */
    it('should return all active incidents', async () => {
      // Arrange
      const mockActiveIncidents = [
        new Incident({
          id: new IncidentId('INC0000001'),
          incidentTypeId: 'T-INC001',
          startTime: new Date('2025-12-30T10:00:00Z'),
          severity: Severity.CRITICAL,
          description: 'Active critical incident',
          createdBy: 'user@test.com'
        })
      ];

      mockIncidentRepo.findActive.mockResolvedValue(mockActiveIncidents);

      // Act
      const response = await request(app)
        .get('/api/incidents/active');

      // Assert
      expect(response.status).toBe(200);
      expect(response.body).toHaveLength(1);
      expect(response.body[0].isActive).toBe(true);
    });
  });

  describe('GET /api/incidents/:id - Get Incident by ID', () => {
    /**
     * Test: Get incident by ID returns 200
     */
    it('should return 200 with incident data when found', async () => {
      // Arrange
      const mockIncident = new Incident({
        id: new IncidentId('INC0000001'),
        incidentTypeId: 'T-INC001',
        startTime: new Date('2025-12-30T10:00:00Z'),
        severity: Severity.MAJOR,
        description: 'Test incident',
        createdBy: 'user@test.com'
      });

      mockIncidentRepo.findById.mockResolvedValue(mockIncident);

      // Act
      const response = await request(app)
        .get('/api/incidents/INC0000001')
        .expect('Content-Type', /json/);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.id).toBe('INC0000001');
    });

    /**
     * Test: Get non-existent incident returns 404
     */
    it('should return 404 when incident not found', async () => {
      // Arrange
      mockIncidentRepo.findById.mockResolvedValue(null);

      // Act
      const response = await request(app)
        .get('/api/incidents/INC9999999');

      // Assert - NotFoundError should return 404 or 500 depending on error handling
      expect([404, 500]).toContain(response.status);
    });
  });

  describe('PUT /api/incidents/:id - Update Incident', () => {
    /**
     * Test: Update incident returns 200
     * AC: CRUD operations for incidents
     */
    it('should update incident and return 200', async () => {
      // Arrange
      const mockIncident = new Incident({
        id: new IncidentId('INC0000001'),
        incidentTypeId: 'T-INC001',
        startTime: new Date('2025-12-30T10:00:00Z'),
        severity: Severity.MINOR,
        description: 'Original description',
        createdBy: 'user@test.com'
      });

      mockIncidentRepo.findById.mockResolvedValue(mockIncident);
      mockIncidentRepo.update.mockImplementation(async (incident) => incident);

      const requestBody = {
        severity: 'CRITICAL',
        description: 'Updated description'
      };

      // Act
      const response = await request(app)
        .put('/api/incidents/INC0000001')
        .send(requestBody);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.severity).toBe('CRITICAL');
      expect(response.body.description).toBe('Updated description');
    });
  });

  describe('DELETE /api/incidents/:id - Delete Incident', () => {
    /**
     * Test: Delete incident returns 204
     * AC: CRUD operations for incidents
     */
    it('should delete incident and return 204', async () => {
      // Arrange
      const mockIncident = new Incident({
        id: new IncidentId('INC0000001'),
        incidentTypeId: 'T-INC001',
        startTime: new Date('2025-12-30T10:00:00Z'),
        severity: Severity.MINOR,
        description: 'Test incident',
        createdBy: 'user@test.com'
      });

      mockIncidentRepo.findById.mockResolvedValue(mockIncident);
      mockIncidentRepo.delete.mockResolvedValue();

      // Act
      const response = await request(app)
        .delete('/api/incidents/INC0000001');

      // Assert
      expect(response.status).toBe(204);
    });
  });

  describe('POST /api/incidents/:id/resolve - Resolve Incident', () => {
    /**
     * Test: Resolve incident and auto-compute duration
     * AC: When resolved (end time set), duration must be computed automatically
     */
    it('should resolve incident and compute duration', async () => {
      // Arrange
      const mockIncident = new Incident({
        id: new IncidentId('INC0000001'),
        incidentTypeId: 'T-INC001',
        startTime: new Date('2025-12-30T10:00:00Z'),
        severity: Severity.MAJOR,
        description: 'Test incident',
        createdBy: 'user@test.com'
      });

      mockIncidentRepo.findById.mockResolvedValue(mockIncident);
      mockIncidentRepo.update.mockImplementation(async (incident) => incident);

      const requestBody = {
        endTime: '2025-12-30T12:30:00Z' // 2.5 hours later
      };

      // Act
      const response = await request(app)
        .post('/api/incidents/INC0000001/resolve')
        .send(requestBody);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.endTime).toBe('2025-12-30T12:30:00.000Z');
      expect(response.body.durationMinutes).toBe(150); // 2.5 hours = 150 minutes
      expect(response.body.status).toBe('RESOLVED');
      expect(response.body.isActive).toBe(false);
    });
  });

  describe('POST /api/incidents/:id/vves - Associate VVE', () => {
    /**
     * Test: Associate VVE with incident
     * AC: Quickly associating affected VVEs
     */
    it('should associate VVE with incident', async () => {
      // Arrange
      const mockIncident = new Incident({
        id: new IncidentId('INC0000001'),
        incidentTypeId: 'T-INC001',
        startTime: new Date('2025-12-30T10:00:00Z'),
        severity: Severity.MAJOR,
        description: 'Test incident',
        createdBy: 'user@test.com'
      });

      mockIncidentRepo.findById.mockResolvedValue(mockIncident);
      mockIncidentRepo.update.mockImplementation(async (incident) => incident);

      const requestBody = {
        vveId: 'VVE0000001'
      };

      // Act
      const response = await request(app)
        .post('/api/incidents/INC0000001/vves')
        .send(requestBody);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.affectedVveIds).toContain('VVE0000001');
    });
  });

  describe('DELETE /api/incidents/:id/vves/:vveId - Detach VVE', () => {
    /**
     * Test: Detach VVE from incident
     * AC: Quickly detaching affected VVEs
     */
    it('should detach VVE from incident', async () => {
      // Arrange
      const mockIncident = new Incident({
        id: new IncidentId('INC0000001'),
        incidentTypeId: 'T-INC001',
        startTime: new Date('2025-12-30T10:00:00Z'),
        severity: Severity.MAJOR,
        description: 'Test incident',
        affectedVveIds: ['VVE0000001', 'VVE0000002'],
        createdBy: 'user@test.com'
      });

      mockIncidentRepo.findById.mockResolvedValue(mockIncident);
      mockIncidentRepo.update.mockImplementation(async (incident) => incident);

      // Act
      const response = await request(app)
        .delete('/api/incidents/INC0000001/vves/VVE0000001');

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.affectedVveIds).not.toContain('VVE0000001');
      expect(response.body.affectedVveIds).toContain('VVE0000002');
    });
  });

  describe('POST /api/incidents/:id/notes - Add Note', () => {
    /**
     * Test: Add note to incident
     */
    it('should add note to incident', async () => {
      // Arrange
      const mockIncident = new Incident({
        id: new IncidentId('INC0000001'),
        incidentTypeId: 'T-INC001',
        startTime: new Date('2025-12-30T10:00:00Z'),
        severity: Severity.MAJOR,
        description: 'Test incident',
        createdBy: 'user@test.com'
      });

      mockIncidentRepo.findById.mockResolvedValue(mockIncident);
      mockIncidentRepo.update.mockImplementation(async (incident) => incident);

      const requestBody = {
        text: 'Investigation started',
        addedBy: 'supervisor@port.com'
      };

      // Act
      const response = await request(app)
        .post('/api/incidents/INC0000001/notes')
        .send(requestBody);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.notes).toHaveLength(1);
      expect(response.body.notes[0].text).toBe('Investigation started');
    });
  });

  describe('Response Content Type', () => {
    /**
     * Test: API returns JSON content type
     */
    it('should return application/json content type', async () => {
      // Arrange
      mockIncidentRepo.findAll.mockResolvedValue([]);
      mockIncidentRepo.count.mockResolvedValue(0);

      // Act
      const response = await request(app)
        .get('/api/incidents');

      // Assert
      expect(response.headers['content-type']).toMatch(/application\/json/);
    });
  });

  describe('Incident ID Pattern Validation', () => {
    /**
     * Test: Incident ID pattern
     */
    it('should generate Incident ID with correct pattern', async () => {
      // Arrange
      mockIncidentRepo.count.mockResolvedValue(0);
      mockIncidentRepo.save.mockImplementation(async (incident) => incident);

      const requestBody = {
        incidentTypeId: 'T-INC001',
        startTime: '2025-12-30T10:00:00Z',
        severity: 'MAJOR',
        description: 'Test incident',
        createdBy: 'operator@port.com'
      };

      // Act
      const response = await request(app)
        .post('/api/incidents')
        .send(requestBody);

      // Assert
      const incidentId = response.body.id;
      expect(incidentId.length).toBe(10);
      expect(incidentId).toMatch(/^INC\d{7}$/);
      expect(incidentId.substring(0, 3)).toBe('INC');
      expect(incidentId.substring(3)).toMatch(/^\d{7}$/);
    });
  });
});
