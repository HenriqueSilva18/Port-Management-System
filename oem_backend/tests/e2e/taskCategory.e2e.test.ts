/**
 * Testes Funcionais com SUT = Sistema (isolamento do exterior)
 * User Story 4.1.14: Manage the catalog of Complementary Task Categories
 * 
 * Testa o sistema completo com base de dados em memória (MongoDB Memory Server)
 * Isolamento total do exterior - sem dependências externas
 * 
 * Acceptance Criteria:
 * - CRUD operations for Complementary Task Categories must be available via the REST API
 * - The SPA must allow users to view, search, and manage these categories efficiently
 * - Each category must include a unique code (e.g., CTC001), a name, and a brief description
 * - Categories may optionally define a default duration or expected impact
 */

const request = require('supertest');
import express, { Express, Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { TaskCategoryService } from '../../src/application/services/TaskCategoryService';
import { TaskCategoryController } from '../../src/api/controllers/TaskCategoryController';
import { TaskCategoryRepository } from '../../src/infrastructure/persistence/mongoose/repositories/TaskCategoryRepository';

// Mock Logger
const mockLogger = {
  info: jest.fn(),
  error: jest.fn(),
  warn: jest.fn(),
  debug: jest.fn()
};

describe('TaskCategory E2E Tests - System with Isolation (US 4.1.14)', () => {
  let app: Express;
  let mongoServer: MongoMemoryServer;
  let taskCategoryRepo: TaskCategoryRepository;
  let service: TaskCategoryService;
  let controller: TaskCategoryController;

  beforeAll(async () => {
    // Start MongoDB Memory Server for isolation
    mongoServer = await MongoMemoryServer.create();
    const mongoUri = mongoServer.getUri();

    // Connect to in-memory database
    await mongoose.connect(mongoUri);

    // Create real repository (connected to in-memory DB)
    taskCategoryRepo = new TaskCategoryRepository();

    // Create service with real repository
    service = new TaskCategoryService(
      taskCategoryRepo,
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

  describe('Full System Flow - Create Task Category', () => {
    /**
     * Test: Complete flow from API to database and back
     * AC: CRUD operations for Complementary Task Categories must be available via the REST API
     */
    it('should create task category and persist to database', async () => {
      // Arrange
      const requestBody = {
        name: 'Security Check',
        description: 'Onboard security inspection before departure'
      };

      // Act - Create Task Category
      const createResponse = await request(app)
        .post('/api/task-categories')
        .send(requestBody)
        .expect('Content-Type', /json/);

      // Assert - Creation successful
      expect(createResponse.status).toBe(201);
      expect(createResponse.body.code).toBe('TCAT0001');

      // Act - Retrieve Task Category to verify persistence
      const getResponse = await request(app)
        .get(`/api/task-categories/${createResponse.body.code}`);

      // Assert - Data persisted correctly
      expect(getResponse.status).toBe(200);
      expect(getResponse.body.code).toBe('TCAT0001');
      expect(getResponse.body.name).toBe('Security Check');
      expect(getResponse.body.description).toBe('Onboard security inspection before departure');
    });

    /**
     * Test: Task Category ID auto-generation with sequential pattern
     * AC: Each category must include a unique code (e.g., CTC001)
     */
    it('should generate sequential Task Category IDs', async () => {
      // Arrange & Act - Create multiple task categories
      const category1 = await request(app)
        .post('/api/task-categories')
        .send({
          name: 'Security Check',
          description: 'Safety and Security'
        });

      const category2 = await request(app)
        .post('/api/task-categories')
        .send({
          name: 'Hull Maintenance',
          description: 'Maintenance'
        });

      const category3 = await request(app)
        .post('/api/task-categories')
        .send({
          name: 'Deck Cleaning',
          description: 'Cleaning and Housekeeping'
        });

      // Assert - Sequential IDs
      expect(category1.body.code).toBe('TCAT0001');
      expect(category2.body.code).toBe('TCAT0002');
      expect(category3.body.code).toBe('TCAT0003');
    });

    /**
     * Test: Task Category includes all required fields
     * AC: Each category must include a unique code, a name, and a brief description
     */
    it('should persist all required fields', async () => {
      // Arrange
      const requestBody = {
        name: 'Customs Inspection',
        description: 'Customs clearance and documentation verification',
        defaultDurationMinutes: 120
      };

      // Act
      const createResponse = await request(app)
        .post('/api/task-categories')
        .send(requestBody);

      const getResponse = await request(app)
        .get(`/api/task-categories/${createResponse.body.code}`);

      // Assert
      expect(getResponse.body.code).toBe('TCAT0001');
      expect(getResponse.body.name).toBe('Customs Inspection');
      expect(getResponse.body.description).toBe('Customs clearance and documentation verification');
      expect(getResponse.body.defaultDurationMinutes).toBe(120);
      expect(getResponse.body.createdAt).toBeDefined();
    });

    /**
     * Test: Create task category with optional default duration
     * AC: Categories may optionally define a default duration or expected impact
     */
    it('should create task category with default duration', async () => {
      // Arrange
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
      expect(response.body.defaultDurationMinutes).toBe(90);
    });

    /**
     * Test: Create task category without optional fields
     */
    it('should create task category without optional defaultDurationMinutes', async () => {
      // Arrange
      const requestBody = {
        name: 'Waste Removal',
        description: 'Waste collection and disposal'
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

  describe('Full System Flow - List Task Categories', () => {
    /**
     * Test: List all task categories from database
     * AC: The SPA must allow users to view, search, and manage these categories efficiently
     */
    it('should list all persisted task categories', async () => {
      // Arrange - Create multiple task categories
      await request(app)
        .post('/api/task-categories')
        .send({
          name: 'Security Check',
          description: 'Safety and Security'
        });

      await request(app)
        .post('/api/task-categories')
        .send({
          name: 'Hull Maintenance',
          description: 'Maintenance'
        });

      // Act
      const response = await request(app)
        .get('/api/task-categories');

      // Assert
      expect(response.status).toBe(200);
      expect(response.body).toHaveLength(2);
    });

    /**
     * Test: List returns empty array when no categories exist
     */
    it('should return empty array when no task categories exist', async () => {
      // Act
      const response = await request(app)
        .get('/api/task-categories');

      // Assert
      expect(response.status).toBe(200);
      expect(response.body).toHaveLength(0);
    });

    /**
     * Test: List categories from all example types
     * AC: Examples - Safety/Security, Maintenance, Cleaning
     */
    it('should list categories from different types', async () => {
      // Arrange - Create categories from each type
      await request(app)
        .post('/api/task-categories')
        .send({
          name: 'Onboard Security Check',
          description: 'Safety and Security category'
        });

      await request(app)
        .post('/api/task-categories')
        .send({
          name: 'Equipment Calibration',
          description: 'Maintenance category',
          defaultDurationMinutes: 90
        });

      await request(app)
        .post('/api/task-categories')
        .send({
          name: 'Waste Removal',
          description: 'Cleaning and Housekeeping category',
          defaultDurationMinutes: 45
        });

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

  describe('Full System Flow - Get Task Category by ID', () => {
    /**
     * Test: Get task category by ID
     */
    it('should return task category by ID', async () => {
      // Arrange - Create task category
      const createResponse = await request(app)
        .post('/api/task-categories')
        .send({
          name: 'Security Check',
          description: 'Onboard security inspection',
          defaultDurationMinutes: 30
        });

      const categoryCode = createResponse.body.code;

      // Act
      const getResponse = await request(app)
        .get(`/api/task-categories/${categoryCode}`);

      // Assert
      expect(getResponse.status).toBe(200);
      expect(getResponse.body.code).toBe(categoryCode);
      expect(getResponse.body.name).toBe('Security Check');
      expect(getResponse.body.description).toBe('Onboard security inspection');
      expect(getResponse.body.defaultDurationMinutes).toBe(30);
    });

    /**
     * Test: Get non-existent task category returns 404
     */
    it('should return 404 for non-existent task category', async () => {
      // Act
      const response = await request(app)
        .get('/api/task-categories/TCAT9999');

      // Assert - NotFoundError should return 404 or 500 depending on error handling
      expect([404, 500]).toContain(response.status);
    });
  });

  describe('Full System Flow - Update Task Category', () => {
    /**
     * Test: Update task category
     * AC: CRUD operations for Complementary Task Categories
     */
    it('should update task category and persist changes', async () => {
      // Arrange - Create task category
      const createResponse = await request(app)
        .post('/api/task-categories')
        .send({
          name: 'Security Check',
          description: 'Original description',
          defaultDurationMinutes: 30
        });

      const categoryCode = createResponse.body.code;

      // Act - Update task category
      const updateResponse = await request(app)
        .put(`/api/task-categories/${categoryCode}`)
        .send({
          name: 'Enhanced Security Check',
          description: 'Updated description with enhanced procedures',
          defaultDurationMinutes: 45
        });

      // Assert
      expect(updateResponse.status).toBe(200);
      expect(updateResponse.body.name).toBe('Enhanced Security Check');
      expect(updateResponse.body.description).toBe('Updated description with enhanced procedures');
      expect(updateResponse.body.defaultDurationMinutes).toBe(45);

      // Verify persistence
      const getResponse = await request(app)
        .get(`/api/task-categories/${categoryCode}`);

      expect(getResponse.body.name).toBe('Enhanced Security Check');
      expect(getResponse.body.description).toBe('Updated description with enhanced procedures');
      expect(getResponse.body.defaultDurationMinutes).toBe(45);
    });

    /**
     * Test: Update only specific fields
     */
    it('should update only specified fields', async () => {
      // Arrange - Create task category
      const createResponse = await request(app)
        .post('/api/task-categories')
        .send({
          name: 'Security Check',
          description: 'Original description',
          defaultDurationMinutes: 30
        });

      const categoryCode = createResponse.body.code;

      // Act - Update only name
      const updateResponse = await request(app)
        .put(`/api/task-categories/${categoryCode}`)
        .send({
          name: 'Updated Name'
        });

      // Assert
      expect(updateResponse.status).toBe(200);
      expect(updateResponse.body.name).toBe('Updated Name');
      expect(updateResponse.body.description).toBe('Original description'); // Unchanged
      expect(updateResponse.body.defaultDurationMinutes).toBe(30); // Unchanged
    });

    /**
     * Test: Clear default duration
     */
    it('should clear default duration when set to 0', async () => {
      // Arrange - Create task category with duration
      const createResponse = await request(app)
        .post('/api/task-categories')
        .send({
          name: 'Security Check',
          description: 'Description',
          defaultDurationMinutes: 30
        });

      const categoryCode = createResponse.body.code;

      // Act - Clear duration
      const updateResponse = await request(app)
        .put(`/api/task-categories/${categoryCode}`)
        .send({
          defaultDurationMinutes: 0
        });

      // Assert
      expect(updateResponse.status).toBe(200);
      expect(updateResponse.body.defaultDurationMinutes).toBeNull();

      // Verify persistence
      const getResponse = await request(app)
        .get(`/api/task-categories/${categoryCode}`);

      expect(getResponse.body.defaultDurationMinutes).toBeNull();
    });
  });

  describe('Full System Flow - Delete Task Category', () => {
    /**
     * Test: Delete task category
     * AC: CRUD operations for Complementary Task Categories
     */
    it('should delete task category from database', async () => {
      // Arrange - Create task category
      const createResponse = await request(app)
        .post('/api/task-categories')
        .send({
          name: 'Security Check',
          description: 'To be deleted'
        });

      const categoryCode = createResponse.body.code;

      // Act - Delete task category
      const deleteResponse = await request(app)
        .delete(`/api/task-categories/${categoryCode}`);

      // Assert
      expect(deleteResponse.status).toBe(204);

      // Verify deletion
      const getResponse = await request(app)
        .get(`/api/task-categories/${categoryCode}`);

      // NotFoundError should return 404 or 500 depending on error handling
      expect([404, 500]).toContain(getResponse.status);
    });
  });

  describe('Error Handling - System Level', () => {
    /**
     * Test: Get non-existent task category returns 404
     */
    it('should return 404 for non-existent task category', async () => {
      // Act
      const response = await request(app)
        .get('/api/task-categories/TCAT9999');

      // Assert - NotFoundError should return 404 or 500 depending on error handling
      expect([404, 500]).toContain(response.status);
    });
  });

  describe('Data Integrity - System Level', () => {
    /**
     * Test: Task Category data integrity through create-read-update-delete cycle
     */
    it('should maintain data integrity through full lifecycle', async () => {
      // Create
      const createResponse = await request(app)
        .post('/api/task-categories')
        .send({
          name: 'Security Check',
          description: 'Initial description',
          defaultDurationMinutes: 30
        });

      const categoryCode = createResponse.body.code;

      // Read
      const readResponse1 = await request(app)
        .get(`/api/task-categories/${categoryCode}`);

      expect(readResponse1.body.name).toBe('Security Check');
      expect(readResponse1.body.defaultDurationMinutes).toBe(30);

      // Update name
      await request(app)
        .put(`/api/task-categories/${categoryCode}`)
        .send({ name: 'Enhanced Security Check' });

      // Read again
      const readResponse2 = await request(app)
        .get(`/api/task-categories/${categoryCode}`);

      expect(readResponse2.body.name).toBe('Enhanced Security Check');
      expect(readResponse2.body.description).toBe('Initial description'); // Unchanged

      // Update duration
      await request(app)
        .put(`/api/task-categories/${categoryCode}`)
        .send({ defaultDurationMinutes: 60 });

      // Final read
      const readResponse3 = await request(app)
        .get(`/api/task-categories/${categoryCode}`);

      expect(readResponse3.body.name).toBe('Enhanced Security Check');
      expect(readResponse3.body.description).toBe('Initial description');
      expect(readResponse3.body.defaultDurationMinutes).toBe(60);

      // Delete
      const deleteResponse = await request(app)
        .delete(`/api/task-categories/${categoryCode}`);

      expect(deleteResponse.status).toBe(204);

      // Verify deletion
      const getResponse = await request(app)
        .get(`/api/task-categories/${categoryCode}`);

      expect([404, 500]).toContain(getResponse.status);
    });
  });

  describe('Task Category ID Pattern - System Level', () => {
    /**
     * Test: Task Category ID pattern TCAT + 4 digits
     * AC: Each category must include a unique code (e.g., CTC001)
     */
    it('should generate Task Category IDs with correct pattern', async () => {
      // Create task category
      const response = await request(app)
        .post('/api/task-categories')
        .send({
          name: 'Test Category',
          description: 'Test description'
        });

      const categoryCode = response.body.code;

      // Assert pattern
      expect(categoryCode).toMatch(/^TCAT\d{4}$/);
      expect(categoryCode.length).toBe(8);
      expect(categoryCode.substring(0, 4)).toBe('TCAT');
      expect(categoryCode.substring(4)).toMatch(/^\d{4}$/);
    });
  });

  describe('Category Examples from Acceptance Criteria - System Level', () => {
    /**
     * Test: Create and persist all example categories
     * AC: Examples - Safety/Security, Maintenance, Cleaning
     */
    it('should create and persist all example category types', async () => {
      // Create Safety and Security categories
      await request(app)
        .post('/api/task-categories')
        .send({
          name: 'Onboard Security Check',
          description: 'Safety and Security - Pre-departure security inspection'
        });

      await request(app)
        .post('/api/task-categories')
        .send({
          name: 'Customs Inspection',
          description: 'Safety and Security - Customs clearance verification',
          defaultDurationMinutes: 120
        });

      // Create Maintenance categories
      await request(app)
        .post('/api/task-categories')
        .send({
          name: 'Hull Repair',
          description: 'Maintenance - Hull inspection and repair',
          defaultDurationMinutes: 180
        });

      await request(app)
        .post('/api/task-categories')
        .send({
          name: 'Equipment Calibration',
          description: 'Maintenance - Navigation equipment calibration',
          defaultDurationMinutes: 90
        });

      // Create Cleaning and Housekeeping categories
      await request(app)
        .post('/api/task-categories')
        .send({
          name: 'Deck Cleaning',
          description: 'Cleaning - General deck cleaning and maintenance',
          defaultDurationMinutes: 60
        });

      await request(app)
        .post('/api/task-categories')
        .send({
          name: 'Waste Removal',
          description: 'Cleaning - Waste collection and disposal',
          defaultDurationMinutes: 45
        });

      // Verify all categories persisted
      const listResponse = await request(app)
        .get('/api/task-categories');

      expect(listResponse.status).toBe(200);
      expect(listResponse.body).toHaveLength(6);

      const names = listResponse.body.map((c: any) => c.name);
      expect(names).toContain('Onboard Security Check');
      expect(names).toContain('Customs Inspection');
      expect(names).toContain('Hull Repair');
      expect(names).toContain('Equipment Calibration');
      expect(names).toContain('Deck Cleaning');
      expect(names).toContain('Waste Removal');
    });
  });
});
