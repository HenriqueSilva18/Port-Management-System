/**
 * Testes Funcionais de Caixa Opaca com SUT = Agregado e 2+ Camadas
 * User Story 4.1.14: Manage the catalog of Complementary Task Categories
 * 
 * Testa a integração entre Service, Domain Entities e Repository (mocked)
 * 
 * Acceptance Criteria:
 * - CRUD operations for Complementary Task Categories must be available via the REST API
 * - Each category must include a unique code, a name, and a brief description
 * - Categories may optionally define a default duration
 */

import { TaskCategoryService } from '../../../../src/application/services/TaskCategoryService';
import { TaskCategoryRepository, TaskCategory } from '../../../../src/infrastructure/persistence/mongoose/repositories/TaskCategoryRepository';
import { NotFoundError } from '../../../../src/shared/errors';
import { CreateTaskCategoryDTO, UpdateTaskCategoryDTO } from '../../../../src/application/dtos/TaskCategoryDTO';

// Mock Logger
const mockLogger = {
  info: jest.fn(),
  error: jest.fn(),
  warn: jest.fn(),
  debug: jest.fn()
};

// Mock TaskCategory Repository
const createMockTaskCategoryRepository = (): jest.Mocked<TaskCategoryRepository> => ({
  save: jest.fn(),
  findById: jest.fn(),
  findAll: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  count: jest.fn(),
  findMaxId: jest.fn()
} as any);

describe('TaskCategoryService - Integration Tests (US 4.1.14)', () => {
  let service: TaskCategoryService;
  let mockRepo: jest.Mocked<TaskCategoryRepository>;

  beforeEach(() => {
    jest.clearAllMocks();
    mockRepo = createMockTaskCategoryRepository();

    service = new TaskCategoryService(
      mockRepo,
      mockLogger as any
    );
  });

  describe('createTaskCategory - Full Integration Flow', () => {
    /**
     * Test: Full flow - Service creates TaskCategory with auto-generated ID
     * AC: CRUD operations for Complementary Task Categories must be available
     */
    it('should create TaskCategory with auto-generated sequential ID', async () => {
      // Arrange
      const createDTO: CreateTaskCategoryDTO = {
        name: 'Security Check',
        description: 'Onboard security inspection'
      };

      mockRepo.count.mockResolvedValue(0); // First category
      mockRepo.save.mockImplementation(async (category) => category);

      // Act
      const result = await service.createTaskCategory(createDTO);

      // Assert
      expect(result).toBeDefined();
      expect(result.code).toBe('TCAT0001');
      expect(result.name).toBe('Security Check');
      expect(result.description).toBe('Onboard security inspection');
      expect(mockRepo.save).toHaveBeenCalledTimes(1);
    });

    /**
     * Test: ID generation with existing categories
     */
    it('should generate sequential ID based on existing count', async () => {
      // Arrange
      const createDTO: CreateTaskCategoryDTO = {
        name: 'Hull Maintenance',
        description: 'Maintenance work on vessel hull'
      };

      mockRepo.count.mockResolvedValue(5); // 5 existing categories
      mockRepo.findMaxId.mockResolvedValue('TCAT0005');
      mockRepo.save.mockImplementation(async (category) => category);

      // Act
      const result = await service.createTaskCategory(createDTO);

      // Assert
      expect(result.code).toBe('TCAT0006'); // Next sequential ID
    });

    /**
     * Test: Create category with default duration
     * AC: Categories may optionally define a default duration
     */
    it('should create category with default duration', async () => {
      // Arrange
      const createDTO: CreateTaskCategoryDTO = {
        name: 'Customs Inspection',
        description: 'Official customs inspection',
        defaultDurationMinutes: 60
      };

      mockRepo.count.mockResolvedValue(0);
      mockRepo.save.mockImplementation(async (category) => category);

      // Act
      const result = await service.createTaskCategory(createDTO);

      // Assert
      expect(result.defaultDurationMinutes).toBe(60);
    });

    /**
     * Test: Create category without default duration
     */
    it('should create category without default duration', async () => {
      // Arrange
      const createDTO: CreateTaskCategoryDTO = {
        name: 'Deck Cleaning',
        description: 'Cleaning of vessel deck'
      };

      mockRepo.count.mockResolvedValue(0);
      mockRepo.save.mockImplementation(async (category) => ({
        ...category,
        defaultDurationMinutes: undefined
      }));

      // Act
      const result = await service.createTaskCategory(createDTO);

      // Assert
      expect(result.defaultDurationMinutes).toBeNull();
    });
  });

  describe('getTaskCategory - Integration Tests', () => {
    /**
     * Test: Get TaskCategory by ID - Full flow through Service and Repository
     */
    it('should return TaskCategory DTO when found', async () => {
      // Arrange
      const categoryId = 'TCAT0001';
      const mockCategory: TaskCategory = {
        id: categoryId,
        name: 'Security Check',
        description: 'Onboard security inspection',
        defaultDurationMinutes: 30,
        createdAt: new Date('2025-12-30T10:00:00Z')
      };

      mockRepo.findById.mockResolvedValue(mockCategory);

      // Act
      const result = await service.getTaskCategory(categoryId);

      // Assert
      expect(result).toBeDefined();
      expect(result.code).toBe(categoryId);
      expect(result.name).toBe('Security Check');
      expect(result.defaultDurationMinutes).toBe(30);
      expect(mockRepo.findById).toHaveBeenCalledWith(categoryId);
    });

    /**
     * Test: Get TaskCategory by ID - Not found
     */
    it('should throw NotFoundError when TaskCategory does not exist', async () => {
      // Arrange
      mockRepo.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(service.getTaskCategory('TCAT9999'))
        .rejects.toThrow(NotFoundError);
    });
  });

  describe('listTaskCategories - Integration Tests', () => {
    /**
     * Test: List all task categories
     * AC: The SPA must allow users to view, search, and manage these categories
     */
    it('should return list of all task categories', async () => {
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
          description: 'Maintenance work on hull',
          defaultDurationMinutes: 120,
          createdAt: new Date('2025-12-30T11:00:00Z')
        }
      ];

      mockRepo.findAll.mockResolvedValue(mockCategories);

      // Act
      const result = await service.listTaskCategories();

      // Assert
      expect(result).toHaveLength(2);
      expect(result[0].code).toBe('TCAT0001');
      expect(result[1].code).toBe('TCAT0002');
    });

    /**
     * Test: List returns empty array when no categories exist
     */
    it('should return empty array when no categories exist', async () => {
      // Arrange
      mockRepo.findAll.mockResolvedValue([]);

      // Act
      const result = await service.listTaskCategories();

      // Assert
      expect(result).toHaveLength(0);
    });
  });

  describe('updateTaskCategory - Integration Tests', () => {
    /**
     * Test: Update task category
     * AC: CRUD operations for Complementary Task Categories
     */
    it('should update task category name', async () => {
      // Arrange
      const categoryId = 'TCAT0001';
      const existingCategory: TaskCategory = {
        id: categoryId,
        name: 'Security Check',
        description: 'Original description',
        defaultDurationMinutes: 30,
        createdAt: new Date('2025-12-30T10:00:00Z')
      };

      const updateDTO: UpdateTaskCategoryDTO = {
        name: 'Enhanced Security Check'
      };

      mockRepo.findById.mockResolvedValue(existingCategory);
      mockRepo.update.mockImplementation(async (category) => ({
        ...category,
        name: updateDTO.name || category.name
      }));

      // Act
      const result = await service.updateTaskCategory(categoryId, updateDTO);

      // Assert
      expect(result.name).toBe('Enhanced Security Check');
      expect(mockRepo.update).toHaveBeenCalledTimes(1);
    });

    /**
     * Test: Update task category description
     */
    it('should update task category description', async () => {
      // Arrange
      const categoryId = 'TCAT0001';
      const existingCategory: TaskCategory = {
        id: categoryId,
        name: 'Security Check',
        description: 'Original description',
        createdAt: new Date('2025-12-30T10:00:00Z')
      };

      const updateDTO: UpdateTaskCategoryDTO = {
        description: 'Updated description with more details'
      };

      mockRepo.findById.mockResolvedValue(existingCategory);
      mockRepo.update.mockImplementation(async (category) => ({
        ...category,
        description: updateDTO.description
      }));

      // Act
      const result = await service.updateTaskCategory(categoryId, updateDTO);

      // Assert
      expect(result.description).toBe('Updated description with more details');
    });

    /**
     * Test: Update task category default duration
     * AC: Categories may optionally define a default duration
     */
    it('should update task category default duration', async () => {
      // Arrange
      const categoryId = 'TCAT0001';
      const existingCategory: TaskCategory = {
        id: categoryId,
        name: 'Security Check',
        description: 'Description',
        defaultDurationMinutes: 30,
        createdAt: new Date('2025-12-30T10:00:00Z')
      };

      const updateDTO: UpdateTaskCategoryDTO = {
        defaultDurationMinutes: 60
      };

      mockRepo.findById.mockResolvedValue(existingCategory);
      mockRepo.update.mockImplementation(async (category) => ({
        ...category,
        defaultDurationMinutes: 60
      }));

      // Act
      const result = await service.updateTaskCategory(categoryId, updateDTO);

      // Assert
      expect(result.defaultDurationMinutes).toBe(60);
    });

    /**
     * Test: Clear default duration by setting to 0 or null
     */
    it('should clear default duration when set to 0', async () => {
      // Arrange
      const categoryId = 'TCAT0001';
      const existingCategory: TaskCategory = {
        id: categoryId,
        name: 'Security Check',
        description: 'Description',
        defaultDurationMinutes: 30,
        createdAt: new Date('2025-12-30T10:00:00Z')
      };

      const updateDTO: UpdateTaskCategoryDTO = {
        defaultDurationMinutes: 0
      };

      mockRepo.findById.mockResolvedValue(existingCategory);
      mockRepo.update.mockImplementation(async (category) => ({
        ...category,
        defaultDurationMinutes: undefined
      }));

      // Act
      const result = await service.updateTaskCategory(categoryId, updateDTO);

      // Assert
      expect(result.defaultDurationMinutes).toBeNull();
    });

    /**
     * Test: Update non-existent category
     */
    it('should throw NotFoundError when updating non-existent category', async () => {
      // Arrange
      mockRepo.findById.mockResolvedValue(null);

      const updateDTO: UpdateTaskCategoryDTO = {
        name: 'New Name'
      };

      // Act & Assert
      await expect(service.updateTaskCategory('TCAT9999', updateDTO))
        .rejects.toThrow(NotFoundError);
    });
  });

  describe('deleteTaskCategory - Integration Tests', () => {
    /**
     * Test: Delete task category
     * AC: CRUD operations for Complementary Task Categories
     */
    it('should delete task category', async () => {
      // Arrange
      const categoryId = 'TCAT0001';
      mockRepo.delete.mockResolvedValue();

      // Act
      await service.deleteTaskCategory(categoryId);

      // Assert
      expect(mockRepo.delete).toHaveBeenCalledWith(categoryId);
    });

    /**
     * Test: Delete logs success
     */
    it('should log success when deleting category', async () => {
      // Arrange
      const categoryId = 'TCAT0001';
      mockRepo.delete.mockResolvedValue();

      // Act
      await service.deleteTaskCategory(categoryId);

      // Assert
      expect(mockLogger.info).toHaveBeenCalledWith(
        'Task category deleted successfully',
        { id: categoryId }
      );
    });
  });

  describe('ID Generation - Integration Tests', () => {
    /**
     * Test: ID format follows TCAT0001 pattern
     * AC: Unique code (e.g., CTC001)
     */
    it('should generate ID with TCAT prefix and 4 digits', async () => {
      // Arrange
      const createDTO: CreateTaskCategoryDTO = {
        name: 'Test Category',
        description: 'Test description'
      };

      mockRepo.count.mockResolvedValue(0);
      mockRepo.save.mockImplementation(async (category) => category);

      // Act
      const result = await service.createTaskCategory(createDTO);

      // Assert
      expect(result.code).toMatch(/^TCAT\d{4}$/);
    });

    /**
     * Test: Sequential ID generation
     */
    it('should generate sequential IDs correctly', async () => {
      // Arrange
      const createDTO: CreateTaskCategoryDTO = {
        name: 'Test Category',
        description: 'Test description'
      };

      // First call
      mockRepo.count.mockResolvedValueOnce(0);
      mockRepo.findMaxId.mockResolvedValueOnce(null);
      mockRepo.save.mockImplementation(async (category) => category);
      const result1 = await service.createTaskCategory(createDTO);

      // Second call
      mockRepo.count.mockResolvedValueOnce(1);
      mockRepo.findMaxId.mockResolvedValueOnce('TCAT0001');
      const result2 = await service.createTaskCategory(createDTO);

      // Third call
      mockRepo.count.mockResolvedValueOnce(2);
      mockRepo.findMaxId.mockResolvedValueOnce('TCAT0002');
      const result3 = await service.createTaskCategory(createDTO);

      // Assert
      expect(result1.code).toBe('TCAT0001');
      expect(result2.code).toBe('TCAT0002');
      expect(result3.code).toBe('TCAT0003');
    });
  });

  describe('Error Handling - Integration Tests', () => {
    /**
     * Test: Service logs errors appropriately
     */
    it('should log error when repository throws', async () => {
      // Arrange
      const error = new Error('Database connection failed');
      mockRepo.findById.mockRejectedValue(error);

      // Act & Assert
      await expect(service.getTaskCategory('TCAT0001')).rejects.toThrow();
      expect(mockLogger.error).toHaveBeenCalled();
    });
  });
});
