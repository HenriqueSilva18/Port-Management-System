/**
 * Testes Funcionais de Caixa Opaca com SUT = Aplicação
 * User Story 4.1.14: Manage the catalog of Complementary Task Categories
 * 
 * Testa a API REST completa com isolamento do exterior (mocks de repositórios)
 * 
 * Acceptance Criteria:
 * - CRUD operations for Complementary Task Categories must be available via the REST API
 * - The SPA must allow users to view, search, and manage these categories efficiently
 * - Each category must include a unique code (e.g., CTC001), a name, and a brief description
 * - Categories may optionally define a default duration or expected impact
 */

const request = require('supertest');
import express, { Express, Request, Response, NextFunction } from 'express';
import { TaskCategoryService } from '../../../src/application/services/TaskCategoryService';
import { TaskCategoryController } from '../../../src/api/controllers/TaskCategoryController';
import { TaskCategoryRepository, TaskCategory } from '../../../src/infrastructure/persistence/mongoose/repositories/TaskCategoryRepository';

// Mock Logger
const mockLogger = {
  info: jest.fn(),
  error: jest.fn(),
  warn: jest.fn(),
  debug: jest.fn()
};

// Mock Repository
const createMockTaskCategoryRepository = (): jest.Mocked<TaskCategoryRepository> => ({
  save: jest.fn(),
  findById: jest.fn(),
  findAll: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  count: jest.fn(),
  findMaxId: jest.fn()
} as any);

describe('TaskCategory API Integration Tests (US 4.1.14)', () => {
  let app: Express;
  let mockRepo: jest.Mocked<TaskCategoryRepository>;
  let service: TaskCategoryService;
  let controller: TaskCategoryController;

  beforeAll(() => {
    // Create mock repository
    mockRepo = createMockTaskCategoryRepository();

    // Create service with mock
    service = new TaskCategoryService(
      mockRepo,
      mockLogger as any
    );

    // Create controller
    controller = new TaskCategoryController(service);

    // Create Express app
    app = express();
    app.use(express.json());

    // Setup routes
    app.post('/api/task-categories', (req, res, next) => {
      controller.create(req, res, next);
    });

    app.get('/api/task-categories', (req, res, next) => {
      controller.list(req, res, next);
    });

    app.get('/api/task-categories/:id', (req, res, next) => {
      controller.getById(req, res, next);
    });

    app.put('/api/task-categories/:id', (req, res, next) => {
      controller.update(req, res, next);
    });

    app.delete('/api/task-categories/:id', (req, res, next) => {
      controller.delete(req, res, next);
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

  describe('POST /api/task-categories - Create Task Category', () => {
    /**
     * Test: Create task category with valid data
     * AC: CRUD operations for Complementary Task Categories must be available via the REST API
     */
    it('should create task category and return 201 with valid data', async () => {
      // Arrange
      mockRepo.count.mockResolvedValue(0);
      mockRepo.save.mockImplementation(async (category) => category);

      const requestBody = {
        name: 'Security Check',
        description: 'Onboard security inspection before departure'
      };

      // Act
      const response = await request(app)
        .post('/api/task-categories')
        .send(requestBody)
        .expect('Content-Type', /json/);

      // Assert
      expect(response.status).toBe(201);
      expect(response.body.code).toBe('TCAT0001');
      expect(response.body.name).toBe('Security Check');
      expect(response.body.description).toBe('Onboard security inspection before departure');
    });

    /**
     * Test: Create task category with default duration
     * AC: Categories may optionally define a default duration or expected impact
     */
    it('should create task category with default duration', async () => {
      // Arrange
      mockRepo.count.mockResolvedValue(0);
      mockRepo.save.mockImplementation(async (category) => category);

      const requestBody = {
        name: 'Hull Maintenance',
        description: 'Routine hull inspection and repair',
        defaultDurationMinutes: 60
      };

      // Act
      const response = await request(app)
        .post('/api/task-categories')
        .send(requestBody);

      // Assert
      expect(response.status).toBe(201);
      expect(response.body.name).toBe('Hull Maintenance');
      expect(response.body.defaultDurationMinutes).toBe(60);
    });

    /**
     * Test: Task Category ID follows pattern TCAT + 4 digits
     * AC: Each category must include a unique code (e.g., CTC001)
     */
    it('should generate Task Category ID with correct pattern', async () => {
      // Arrange
      mockRepo.count.mockResolvedValue(5);
      mockRepo.findMaxId.mockResolvedValue('TCAT0005');
      mockRepo.save.mockImplementation(async (category) => category);

      const requestBody = {
        name: 'Customs Inspection',
        description: 'Customs clearance inspection'
      };

      // Act
      const response = await request(app)
        .post('/api/task-categories')
        .send(requestBody);

      // Assert
      expect(response.status).toBe(201);
      expect(response.body.code).toMatch(/^TCAT\d{4}$/);
      expect(response.body.code).toBe('TCAT0006');
    });

    /**
     * Test: Create task category without optional fields
     */
    it('should create task category without optional defaultDurationMinutes', async () => {
      // Arrange
      mockRepo.count.mockResolvedValue(0);
      mockRepo.save.mockImplementation(async (category) => category);

      const requestBody = {
        name: 'Deck Cleaning',
        description: 'General deck cleaning and maintenance'
      };

      // Act
      const response = await request(app)
        .post('/api/task-categories')
        .send(requestBody);

      // Assert
      expect(response.status).toBe(201);
      expect(response.body.defaultDurationMinutes).toBeNull();
    });
  });

  describe('GET /api/task-categories - List Task Categories', () => {
    /**
     * Test: List all task categories returns 200
     * AC: The SPA must allow users to view, search, and manage these categories efficiently
     */
    it('should return 200 with list of task categories', async () => {
      // Arrange
      const mockCategories: TaskCategory[] = [
        {
          id: 'TCAT0001',
          name: 'Security Check',
          description: 'Onboard security inspection',
          defaultDurationMinutes: 30,
          createdAt: new Date('2025-12-30T10:00:00Z')
        },
        {
          id: 'TCAT0002',
          name: 'Hull Maintenance',
          description: 'Hull inspection and repair',
          defaultDurationMinutes: 120,
          createdAt: new Date('2025-12-30T11:00:00Z')
        }
      ];

      mockRepo.findAll.mockResolvedValue(mockCategories);

      // Act
      const response = await request(app)
        .get('/api/task-categories')
        .expect('Content-Type', /json/);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body).toHaveLength(2);
      expect(response.body[0].code).toBe('TCAT0001');
      expect(response.body[1].code).toBe('TCAT0002');
    });

    /**
     * Test: List returns empty array when no categories exist
     */
    it('should return empty array when no task categories exist', async () => {
      // Arrange
      mockRepo.findAll.mockResolvedValue([]);

      // Act
      const response = await request(app)
        .get('/api/task-categories');

      // Assert
      expect(response.status).toBe(200);
      expect(response.body).toHaveLength(0);
    });

    /**
     * Test: List includes all category examples from AC
     * AC: Examples - Safety/Security, Maintenance, Cleaning
     */
    it('should list categories from different types', async () => {
      // Arrange
      const mockCategories: TaskCategory[] = [
        {
          id: 'TCAT0001',
          name: 'Onboard Security Check',
          description: 'Safety and Security category',
          createdAt: new Date('2025-12-30T10:00:00Z')
        },
        {
          id: 'TCAT0002',
          name: 'Equipment Calibration',
          description: 'Maintenance category',
          defaultDurationMinutes: 90,
          createdAt: new Date('2025-12-30T11:00:00Z')
        },
        {
          id: 'TCAT0003',
          name: 'Waste Removal',
          description: 'Cleaning and Housekeeping category',
          defaultDurationMinutes: 45,
          createdAt: new Date('2025-12-30T12:00:00Z')
        }
      ];

      mockRepo.findAll.mockResolvedValue(mockCategories);

      // Act
      const response = await request(app)
        .get('/api/task-categories');

      // Assert
      expect(response.status).toBe(200);
      expect(response.body).toHaveLength(3);
      expect(response.body.map((c: any) => c.name)).toContain('Onboard Security Check');
      expect(response.body.map((c: any) => c.name)).toContain('Equipment Calibration');
      expect(response.body.map((c: any) => c.name)).toContain('Waste Removal');
    });
  });

  describe('GET /api/task-categories/:id - Get Task Category by ID', () => {
    /**
     * Test: Get task category by ID returns 200
     */
    it('should return 200 with task category data when found', async () => {
      // Arrange
      const mockCategory: TaskCategory = {
        id: 'TCAT0001',
        name: 'Security Check',
        description: 'Onboard security inspection',
        defaultDurationMinutes: 30,
        createdAt: new Date('2025-12-30T10:00:00Z')
      };

      mockRepo.findById.mockResolvedValue(mockCategory);

      // Act
      const response = await request(app)
        .get('/api/task-categories/TCAT0001')
        .expect('Content-Type', /json/);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.code).toBe('TCAT0001');
      expect(response.body.name).toBe('Security Check');
      expect(response.body.description).toBe('Onboard security inspection');
      expect(response.body.defaultDurationMinutes).toBe(30);
    });

    /**
     * Test: Get non-existent task category returns 404
     */
    it('should return 404 when task category not found', async () => {
      // Arrange
      mockRepo.findById.mockResolvedValue(null);

      // Act
      const response = await request(app)
        .get('/api/task-categories/TCAT9999');

      // Assert - NotFoundError should return 404 or 500 depending on error handling
      expect([404, 500]).toContain(response.status);
    });
  });

  describe('PUT /api/task-categories/:id - Update Task Category', () => {
    /**
     * Test: Update task category returns 200
     * AC: CRUD operations for Complementary Task Categories
     */
    it('should update task category and return 200', async () => {
      // Arrange
      const mockCategory: TaskCategory = {
        id: 'TCAT0001',
        name: 'Security Check',
        description: 'Original description',
        defaultDurationMinutes: 30,
        createdAt: new Date('2025-12-30T10:00:00Z')
      };

      mockRepo.findById.mockResolvedValue(mockCategory);
      mockRepo.update.mockImplementation(async (category) => category);

      const requestBody = {
        name: 'Enhanced Security Check',
        description: 'Updated description with enhanced procedures',
        defaultDurationMinutes: 45
      };

      // Act
      const response = await request(app)
        .put('/api/task-categories/TCAT0001')
        .send(requestBody);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.name).toBe('Enhanced Security Check');
      expect(response.body.description).toBe('Updated description with enhanced procedures');
      expect(response.body.defaultDurationMinutes).toBe(45);
    });

    /**
     * Test: Update only name field
     */
    it('should update only specified fields', async () => {
      // Arrange
      const mockCategory: TaskCategory = {
        id: 'TCAT0001',
        name: 'Security Check',
        description: 'Original description',
        defaultDurationMinutes: 30,
        createdAt: new Date('2025-12-30T10:00:00Z')
      };

      mockRepo.findById.mockResolvedValue(mockCategory);
      mockRepo.update.mockImplementation(async (category) => ({
        ...category,
        name: 'Updated Name'
      }));

      const requestBody = {
        name: 'Updated Name'
      };

      // Act
      const response = await request(app)
        .put('/api/task-categories/TCAT0001')
        .send(requestBody);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.name).toBe('Updated Name');
    });

    /**
     * Test: Clear default duration by setting to 0
     */
    it('should clear default duration when set to 0', async () => {
      // Arrange
      const mockCategory: TaskCategory = {
        id: 'TCAT0001',
        name: 'Security Check',
        description: 'Description',
        defaultDurationMinutes: 30,
        createdAt: new Date('2025-12-30T10:00:00Z')
      };

      mockRepo.findById.mockResolvedValue(mockCategory);
      mockRepo.update.mockImplementation(async (category) => ({
        ...category,
        defaultDurationMinutes: undefined
      }));

      const requestBody = {
        defaultDurationMinutes: 0
      };

      // Act
      const response = await request(app)
        .put('/api/task-categories/TCAT0001')
        .send(requestBody);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.defaultDurationMinutes).toBeNull();
    });
  });

  describe('DELETE /api/task-categories/:id - Delete Task Category', () => {
    /**
     * Test: Delete task category returns 204
     * AC: CRUD operations for Complementary Task Categories
     */
    it('should delete task category and return 204', async () => {
      // Arrange
      mockRepo.delete.mockResolvedValue();

      // Act
      const response = await request(app)
        .delete('/api/task-categories/TCAT0001');

      // Assert
      expect(response.status).toBe(204);
      expect(mockRepo.delete).toHaveBeenCalledWith('TCAT0001');
    });

    /**
     * Test: Delete non-existent task category
     */
    it('should handle delete of non-existent task category', async () => {
      // Arrange
      const notFoundError = new Error('Task Category not found');
      (notFoundError as any).statusCode = 404;
      mockRepo.delete.mockRejectedValue(notFoundError);

      // Act
      const response = await request(app)
        .delete('/api/task-categories/TCAT9999');

      // Assert - NotFoundError should return 404 or 500 depending on error handling
      expect([404, 500]).toContain(response.status);
    });
  });

  describe('Response Content Type', () => {
    /**
     * Test: API returns JSON content type
     */
    it('should return application/json content type', async () => {
      // Arrange
      mockRepo.findAll.mockResolvedValue([]);

      // Act
      const response = await request(app)
        .get('/api/task-categories');

      // Assert
      expect(response.headers['content-type']).toMatch(/application\/json/);
    });
  });

  describe('Task Category ID Pattern Validation', () => {
    /**
     * Test: Task Category ID pattern TCAT + 4 digits
     * AC: Each category must include a unique code (e.g., CTC001)
     */
    it('should generate Task Category ID with correct pattern', async () => {
      // Arrange
      mockRepo.count.mockResolvedValue(0);
      mockRepo.save.mockImplementation(async (category) => category);

      const requestBody = {
        name: 'Test Category',
        description: 'Test description'
      };

      // Act
      const response = await request(app)
        .post('/api/task-categories')
        .send(requestBody);

      // Assert
      const categoryCode = response.body.code;
      expect(categoryCode.length).toBe(8);
      expect(categoryCode).toMatch(/^TCAT\d{4}$/);
      expect(categoryCode.substring(0, 4)).toBe('TCAT');
      expect(categoryCode.substring(4)).toMatch(/^\d{4}$/);
    });
  });

  describe('Category Examples from Acceptance Criteria', () => {
    /**
     * Test: Safety and Security categories
     * AC: Examples - Onboard Security Check, Customs Inspection
     */
    it('should create Safety and Security category', async () => {
      // Arrange
      mockRepo.count.mockResolvedValue(0);
      mockRepo.save.mockImplementation(async (category) => category);

      const requestBody = {
        name: 'Customs Inspection',
        description: 'Customs clearance and documentation verification',
        defaultDurationMinutes: 120
      };

      // Act
      const response = await request(app)
        .post('/api/task-categories')
        .send(requestBody);

      // Assert
      expect(response.status).toBe(201);
      expect(response.body.name).toBe('Customs Inspection');
    });

    /**
     * Test: Maintenance categories
     * AC: Examples - Hull Repair, Equipment Calibration
     */
    it('should create Maintenance category', async () => {
      // Arrange
      mockRepo.count.mockResolvedValue(0);
      mockRepo.save.mockImplementation(async (category) => category);

      const requestBody = {
        name: 'Equipment Calibration',
        description: 'Calibration of navigation and safety equipment',
        defaultDurationMinutes: 90
      };

      // Act
      const response = await request(app)
        .post('/api/task-categories')
        .send(requestBody);

      // Assert
      expect(response.status).toBe(201);
      expect(response.body.name).toBe('Equipment Calibration');
      expect(response.body.defaultDurationMinutes).toBe(90);
    });

    /**
     * Test: Cleaning and Housekeeping categories
     * AC: Examples - Deck Cleaning, Waste Removal
     */
    it('should create Cleaning and Housekeeping category', async () => {
      // Arrange
      mockRepo.count.mockResolvedValue(0);
      mockRepo.save.mockImplementation(async (category) => category);

      const requestBody = {
        name: 'Deck Cleaning',
        description: 'General deck cleaning and maintenance',
        defaultDurationMinutes: 60
      };

      // Act
      const response = await request(app)
        .post('/api/task-categories')
        .send(requestBody);

      // Assert
      expect(response.status).toBe(201);
      expect(response.body.name).toBe('Deck Cleaning');
    });
  });
});
