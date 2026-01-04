/**
 * Testes Funcionais de Caixa Opaca com SUT = Agregado e 2+ Camadas
 * User Story 4.1.13: Record and manage incidents that affect port operations
 * 
 * Testa a integração entre Service, Domain Entities, Value Objects e Repository (mocked)
 * 
 * Acceptance Criteria:
 * - CRUD operations for incidents must be available via the REST API
 * - Filtering and listing incidents by vessel, date range, severity, or status
 * - Quickly associating or detaching affected VVEs
 * - When resolved (end time set), duration must be computed automatically
 */

import { IncidentService } from '../../../../src/application/services/IncidentService';
import { Incident, IncidentStatus, VveAssociationType } from '../../../../src/domain/entities/Incident';
import { IncidentId } from '../../../../src/domain/value-objects/IncidentId';
import { Severity } from '../../../../src/domain/value-objects/Severity';
import { IIncidentRepository, IncidentFilters as DomainIncidentFilters } from '../../../../src/domain/repositories/IIncidentRepository';
import { IVesselVisitExecutionRepository } from '../../../../src/domain/repositories/IVesselVisitExecutionRepository';
import { NotFoundError } from '../../../../src/shared/errors';
import { CreateIncidentDTO, SeverityDTO, VveAssociationTypeDTO } from '../../../../src/application/dtos/IncidentDTO';

// Mock Logger
const mockLogger = {
  info: jest.fn(),
  error: jest.fn(),
  warn: jest.fn(),
  debug: jest.fn()
};

// Mock Incident Repository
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

// Mock VVE Repository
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

describe('IncidentService - Integration Tests (US 4.1.13)', () => {
  let service: IncidentService;
  let mockIncidentRepo: jest.Mocked<IIncidentRepository>;
  let mockVveRepo: jest.Mocked<IVesselVisitExecutionRepository>;

  beforeEach(() => {
    jest.clearAllMocks();
    mockIncidentRepo = createMockIncidentRepository();
    mockVveRepo = createMockVveRepository();

    service = new IncidentService(
      mockIncidentRepo,
      mockVveRepo,
      mockLogger as any
    );
  });

  describe('createIncident - Full Integration Flow', () => {
    /**
     * Test: Full flow - Service creates Incident with auto-generated ID
     * AC: CRUD operations for incidents must be available
     */
    it('should create Incident with auto-generated sequential ID', async () => {
      // Arrange
      const createDTO: CreateIncidentDTO = {
        incidentTypeId: 'T-INC001',
        startTime: '2025-12-30T10:00:00Z',
        severity: SeverityDTO.MAJOR,
        description: 'Equipment malfunction on crane #3',
        createdBy: 'operator@port.com'
      };

      mockIncidentRepo.count.mockResolvedValue(0); // First incident
      mockIncidentRepo.save.mockImplementation(async (incident) => incident);

      // Act
      const result = await service.createIncident(createDTO);

      // Assert
      expect(result).toBeDefined();
      expect(result.id).toBe('INC0000001');
      expect(result.incidentTypeId).toBe('T-INC001');
      expect(result.severity).toBe(SeverityDTO.MAJOR);
      expect(result.status).toBe('OPEN');
      expect(result.isActive).toBe(true);
      expect(mockIncidentRepo.save).toHaveBeenCalledTimes(1);
    });

    /**
     * Test: Incident ID generation with existing incidents
     */
    it('should generate sequential Incident ID based on existing count', async () => {
      // Arrange
      const createDTO: CreateIncidentDTO = {
        incidentTypeId: 'T-INC002',
        startTime: '2025-12-30T14:00:00Z',
        severity: SeverityDTO.CRITICAL,
        description: 'Power outage in terminal B',
        createdBy: 'supervisor@port.com'
      };

      mockIncidentRepo.count.mockResolvedValue(5); // 5 existing incidents
      mockIncidentRepo.findMaxId.mockResolvedValue('INC0000005');
      mockIncidentRepo.save.mockImplementation(async (incident) => incident);

      // Act
      const result = await service.createIncident(createDTO);

      // Assert
      expect(result.id).toBe('INC0000006'); // Next sequential ID
    });

    /**
     * Test: Create incident with affected VVEs
     * AC: An incident may affect specific VVEs (manually selected)
     */
    it('should create incident with affected VVE IDs', async () => {
      // Arrange
      const createDTO: CreateIncidentDTO = {
        incidentTypeId: 'T-INC001',
        startTime: '2025-12-30T10:00:00Z',
        severity: SeverityDTO.MAJOR,
        description: 'Weather delay affecting multiple vessels',
        affectedVveIds: ['VVE0000001', 'VVE0000002'],
        vveAssociationType: VveAssociationTypeDTO.SPECIFIC,
        createdBy: 'operator@port.com'
      };

      mockIncidentRepo.count.mockResolvedValue(0);
      mockIncidentRepo.save.mockImplementation(async (incident) => incident);

      // Act
      const result = await service.createIncident(createDTO);

      // Assert
      expect(result.affectedVveIds).toEqual(['VVE0000001', 'VVE0000002']);
      expect(result.vveAssociationType).toBe(VveAssociationTypeDTO.SPECIFIC);
    });

    /**
     * Test: Create incident affecting all active VVEs
     * AC: An incident may affect (i) all ongoing VVEs
     */
    it('should create incident affecting all active VVEs', async () => {
      // Arrange
      const createDTO: CreateIncidentDTO = {
        incidentTypeId: 'T-INC003',
        startTime: '2025-12-30T10:00:00Z',
        severity: SeverityDTO.CRITICAL,
        description: 'Port-wide emergency',
        vveAssociationType: VveAssociationTypeDTO.ALL_ACTIVE,
        createdBy: 'admin@port.com'
      };

      mockIncidentRepo.count.mockResolvedValue(0);
      mockIncidentRepo.save.mockImplementation(async (incident) => incident);

      // Act
      const result = await service.createIncident(createDTO);

      // Assert
      expect(result.vveAssociationType).toBe(VveAssociationTypeDTO.ALL_ACTIVE);
    });
  });

  describe('getIncident - Integration Tests', () => {
    /**
     * Test: Get Incident by ID - Full flow through Service and Repository
     */
    it('should return Incident DTO when found', async () => {
      // Arrange
      const incidentId = 'INC0000001';
      const mockIncident = new Incident({
        id: new IncidentId(incidentId),
        incidentTypeId: 'T-INC001',
        startTime: new Date('2025-12-30T10:00:00Z'),
        severity: Severity.MAJOR,
        description: 'Test incident',
        createdBy: 'test@example.com'
      });

      mockIncidentRepo.findById.mockResolvedValue(mockIncident);

      // Act
      const result = await service.getIncident(incidentId);

      // Assert
      expect(result).toBeDefined();
      expect(result.id).toBe(incidentId);
      expect(result.incidentTypeId).toBe('T-INC001');
      expect(mockIncidentRepo.findById).toHaveBeenCalledWith(expect.any(IncidentId));
    });

    /**
     * Test: Get Incident by ID - Not found
     */
    it('should throw NotFoundError when Incident does not exist', async () => {
      // Arrange
      mockIncidentRepo.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(service.getIncident('INC9999999'))
        .rejects.toThrow(NotFoundError);
    });
  });

  describe('listIncidents - Integration Tests', () => {
    /**
     * Test: List all incidents with pagination
     * AC: Filtering and listing incidents
     */
    it('should return paginated list of incidents', async () => {
      // Arrange
      const mockIncidents = [
        new Incident({
          id: new IncidentId('INC0000001'),
          incidentTypeId: 'T-INC001',
          startTime: new Date('2025-12-30T10:00:00Z'),
          severity: Severity.MAJOR,
          description: 'Incident 1',
          createdBy: 'user1@test.com'
        }),
        new Incident({
          id: new IncidentId('INC0000002'),
          incidentTypeId: 'T-INC002',
          startTime: new Date('2025-12-30T14:00:00Z'),
          severity: Severity.MINOR,
          description: 'Incident 2',
          createdBy: 'user2@test.com'
        })
      ];

      mockIncidentRepo.findAll.mockResolvedValue(mockIncidents);
      mockIncidentRepo.count.mockResolvedValue(2);

      // Act
      const result = await service.listIncidents({}, { page: 1, limit: 10 });

      // Assert
      expect(result.data).toHaveLength(2);
      expect(result.pagination.total).toBe(2);
      expect(result.pagination.page).toBe(1);
    });

    /**
     * Test: List incidents with severity filter
     * AC: Filtering incidents by severity
     */
    it('should apply severity filter when listing incidents', async () => {
      // Arrange
      mockIncidentRepo.findAll.mockResolvedValue([]);
      mockIncidentRepo.count.mockResolvedValue(0);

      const filters = {
        severity: SeverityDTO.CRITICAL
      };

      // Act
      await service.listIncidents(filters, { page: 1, limit: 10 });

      // Assert
      expect(mockIncidentRepo.findAll).toHaveBeenCalledWith(
        expect.objectContaining({ severity: SeverityDTO.CRITICAL }),
        expect.any(Object)
      );
    });

    /**
     * Test: List incidents with date range filter
     * AC: Filtering incidents by date range
     */
    it('should apply date range filter when listing incidents', async () => {
      // Arrange
      mockIncidentRepo.findAll.mockResolvedValue([]);
      mockIncidentRepo.count.mockResolvedValue(0);

      const filters = {
        startTimeAfter: '2025-12-01T00:00:00Z',
        startTimeBefore: '2025-12-31T23:59:59Z'
      };

      // Act
      await service.listIncidents(filters, { page: 1, limit: 10 });

      // Assert
      expect(mockIncidentRepo.findAll).toHaveBeenCalledWith(
        expect.objectContaining({
          startTimeAfter: expect.any(Date),
          startTimeBefore: expect.any(Date)
        }),
        expect.any(Object)
      );
    });

    /**
     * Test: List incidents with status filter (active/resolved)
     * AC: Filtering incidents by status (active/resolved)
     */
    it('should apply isActive filter when listing incidents', async () => {
      // Arrange
      mockIncidentRepo.findAll.mockResolvedValue([]);
      mockIncidentRepo.count.mockResolvedValue(0);

      const filters = {
        isActive: true
      };

      // Act
      await service.listIncidents(filters, { page: 1, limit: 10 });

      // Assert
      expect(mockIncidentRepo.findAll).toHaveBeenCalledWith(
        expect.objectContaining({ isActive: true }),
        expect.any(Object)
      );
    });
  });

  describe('getActiveIncidents - Integration Tests', () => {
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
      const result = await service.getActiveIncidents();

      // Assert
      expect(result).toHaveLength(1);
      expect(result[0].isActive).toBe(true);
      expect(mockIncidentRepo.findActive).toHaveBeenCalledTimes(1);
    });
  });

  describe('resolveIncident - Integration Tests', () => {
    /**
     * Test: Resolve incident and auto-compute duration
     * AC: When resolved (end time set), duration must be computed automatically
     */
    it('should resolve incident and compute duration', async () => {
      // Arrange
      const incidentId = 'INC0000001';
      const mockIncident = new Incident({
        id: new IncidentId(incidentId),
        incidentTypeId: 'T-INC001',
        startTime: new Date('2025-12-30T10:00:00Z'),
        severity: Severity.MAJOR,
        description: 'Test incident',
        createdBy: 'test@example.com'
      });

      mockIncidentRepo.findById.mockResolvedValue(mockIncident);
      mockIncidentRepo.update.mockImplementation(async (incident) => incident);

      const resolveDTO = {
        endTime: '2025-12-30T12:30:00Z' // 2.5 hours later
      };

      // Act
      const result = await service.resolveIncident(incidentId, resolveDTO);

      // Assert
      expect(result.endTime).toBe('2025-12-30T12:30:00.000Z');
      expect(result.durationMinutes).toBe(150); // 2.5 hours = 150 minutes
      expect(result.status).toBe('RESOLVED');
      expect(result.isActive).toBe(false);
    });

    /**
     * Test: Resolve non-existent incident
     */
    it('should throw NotFoundError when resolving non-existent incident', async () => {
      // Arrange
      mockIncidentRepo.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(service.resolveIncident('INC9999999', { endTime: '2025-12-30T12:00:00Z' }))
        .rejects.toThrow(NotFoundError);
    });
  });

  describe('associateVve - Integration Tests', () => {
    /**
     * Test: Associate VVE with incident
     * AC: Quickly associating affected VVEs
     */
    it('should associate VVE with incident', async () => {
      // Arrange
      const incidentId = 'INC0000001';
      const mockIncident = new Incident({
        id: new IncidentId(incidentId),
        incidentTypeId: 'T-INC001',
        startTime: new Date('2025-12-30T10:00:00Z'),
        severity: Severity.MAJOR,
        description: 'Test incident',
        createdBy: 'test@example.com'
      });

      mockIncidentRepo.findById.mockResolvedValue(mockIncident);
      mockIncidentRepo.update.mockImplementation(async (incident) => incident);

      // Act
      const result = await service.associateVve(incidentId, { vveId: 'VVE0000001' });

      // Assert
      expect(result.affectedVveIds).toContain('VVE0000001');
      expect(mockIncidentRepo.update).toHaveBeenCalledTimes(1);
    });
  });

  describe('detachVve - Integration Tests', () => {
    /**
     * Test: Detach VVE from incident
     * AC: Quickly detaching affected VVEs
     */
    it('should detach VVE from incident', async () => {
      // Arrange
      const incidentId = 'INC0000001';
      const mockIncident = new Incident({
        id: new IncidentId(incidentId),
        incidentTypeId: 'T-INC001',
        startTime: new Date('2025-12-30T10:00:00Z'),
        severity: Severity.MAJOR,
        description: 'Test incident',
        affectedVveIds: ['VVE0000001', 'VVE0000002'],
        createdBy: 'test@example.com'
      });

      mockIncidentRepo.findById.mockResolvedValue(mockIncident);
      mockIncidentRepo.update.mockImplementation(async (incident) => incident);

      // Act
      const result = await service.detachVve(incidentId, 'VVE0000001');

      // Assert
      expect(result.affectedVveIds).not.toContain('VVE0000001');
      expect(result.affectedVveIds).toContain('VVE0000002');
    });
  });

  describe('updateIncident - Integration Tests', () => {
    /**
     * Test: Update incident
     * AC: CRUD operations for incidents
     */
    it('should update incident fields', async () => {
      // Arrange
      const incidentId = 'INC0000001';
      const mockIncident = new Incident({
        id: new IncidentId(incidentId),
        incidentTypeId: 'T-INC001',
        startTime: new Date('2025-12-30T10:00:00Z'),
        severity: Severity.MINOR,
        description: 'Original description',
        createdBy: 'test@example.com'
      });

      mockIncidentRepo.findById.mockResolvedValue(mockIncident);
      mockIncidentRepo.update.mockImplementation(async (incident) => incident);

      const updateDTO = {
        severity: SeverityDTO.CRITICAL,
        description: 'Updated description'
      };

      // Act
      const result = await service.updateIncident(incidentId, updateDTO);

      // Assert
      expect(result.severity).toBe(SeverityDTO.CRITICAL);
      expect(result.description).toBe('Updated description');
    });
  });

  describe('deleteIncident - Integration Tests', () => {
    /**
     * Test: Delete incident
     * AC: CRUD operations for incidents
     */
    it('should delete incident', async () => {
      // Arrange
      const incidentId = 'INC0000001';
      const mockIncident = new Incident({
        id: new IncidentId(incidentId),
        incidentTypeId: 'T-INC001',
        startTime: new Date('2025-12-30T10:00:00Z'),
        severity: Severity.MINOR,
        description: 'Test incident',
        createdBy: 'test@example.com'
      });

      mockIncidentRepo.findById.mockResolvedValue(mockIncident);
      mockIncidentRepo.delete.mockResolvedValue();

      // Act
      await service.deleteIncident(incidentId);

      // Assert
      expect(mockIncidentRepo.delete).toHaveBeenCalledWith(expect.any(IncidentId));
    });

    /**
     * Test: Delete non-existent incident
     */
    it('should throw NotFoundError when deleting non-existent incident', async () => {
      // Arrange
      mockIncidentRepo.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(service.deleteIncident('INC9999999'))
        .rejects.toThrow(NotFoundError);
    });
  });

  describe('addNote - Integration Tests', () => {
    /**
     * Test: Add note to incident
     */
    it('should add note to incident', async () => {
      // Arrange
      const incidentId = 'INC0000001';
      const mockIncident = new Incident({
        id: new IncidentId(incidentId),
        incidentTypeId: 'T-INC001',
        startTime: new Date('2025-12-30T10:00:00Z'),
        severity: Severity.MAJOR,
        description: 'Test incident',
        createdBy: 'test@example.com'
      });

      mockIncidentRepo.findById.mockResolvedValue(mockIncident);
      mockIncidentRepo.update.mockImplementation(async (incident) => incident);

      const noteDTO = {
        text: 'Investigation started',
        addedBy: 'supervisor@port.com'
      };

      // Act
      const result = await service.addNote(incidentId, noteDTO);

      // Assert
      expect(result.notes).toHaveLength(1);
      expect(result.notes[0].text).toBe('Investigation started');
      expect(result.notes[0].addedBy).toBe('supervisor@port.com');
    });
  });

  describe('Error Handling - Integration Tests', () => {
    /**
     * Test: Service logs errors appropriately
     */
    it('should log error when repository throws', async () => {
      // Arrange
      const error = new Error('Database connection failed');
      mockIncidentRepo.findById.mockRejectedValue(error);

      // Act & Assert
      await expect(service.getIncident('INC0000001')).rejects.toThrow();
      expect(mockLogger.error).toHaveBeenCalled();
    });
  });
});
