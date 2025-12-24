import { OperationPlanService } from '../../../../src/application/services/OperationPlanService';
import { IOperationPlanRepository, PlanStatus, EnhancedPlanFilters, EnhancedPagination } from '../../../../src/domain/repositories';
import { IVvnApiClient } from '../../../../src/domain/services/IVvnApiClient';
import { GeneratePlanUseCase } from '../../../../src/application/services/scheduling/GeneratePlanUseCase';
import { Logger } from '../../../../src/shared/logger/logger';
import { SearchOperationPlansDTO } from '../../../../src/application/dtos/OperationPlanDTO';
import { ValidationError } from '../../../../src/shared/errors';
import { OperationPlan } from '../../../../src/domain/entities/OperationPlan';
import { OperationPlanId } from '../../../../src/domain/value-objects/OperationPlanId';

describe('OperationPlanService - searchOperationPlans', () => {
  let service: OperationPlanService;
  let mockRepo: jest.Mocked<IOperationPlanRepository>;
  let mockVvnClient: jest.Mocked<IVvnApiClient>;
  let mockGeneratePlanUseCase: jest.Mocked<GeneratePlanUseCase>;
  let mockLogger: jest.Mocked<Logger>;

  beforeEach(() => {
    // Create mock repository
    mockRepo = {
      save: jest.fn(),
      findById: jest.fn(),
      findByVesselVisitId: jest.fn(),
      findAll: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    } as jest.Mocked<IOperationPlanRepository>;

    // Create mock VVN client
    mockVvnClient = {
      getVvnsByDate: jest.fn(),
      getVvnById: jest.fn(),
    } as any;

    // Create mock generate plan use case
    mockGeneratePlanUseCase = {
      execute: jest.fn(),
    } as any;

    // Create mock logger
    mockLogger = {
      info: jest.fn(),
      error: jest.fn(),
      warn: jest.fn(),
      debug: jest.fn(),
    } as any;

    // Create service instance
    service = new OperationPlanService(
      mockRepo,
      mockVvnClient,
      mockGeneratePlanUseCase,
      mockLogger
    );
  });

  describe('Date parsing and validation', () => {
    it('should parse single date parameter correctly', async () => {
      const searchDto: SearchOperationPlansDTO = {
        date: '15-01-2024'
      };

      mockRepo.findAll.mockResolvedValue([]);
      mockRepo.count.mockResolvedValue(0);

      await service.searchOperationPlans(searchDto);

      expect(mockRepo.findAll).toHaveBeenCalledWith(
        expect.objectContaining({
          targetDateStart: expect.any(Date),
          targetDateEnd: expect.any(Date)
        }),
        expect.any(Object)
      );

      const filters = mockRepo.findAll.mock.calls[0][0] as EnhancedPlanFilters;
      expect(filters.targetDateStart?.toISOString()).toBe('2024-01-15T00:00:00.000Z');
      expect(filters.targetDateEnd?.toISOString()).toBe('2024-01-15T23:59:59.999Z');
    });

    it('should parse date range parameters correctly', async () => {
      const searchDto: SearchOperationPlansDTO = {
        startDate: '01-01-2024',
        endDate: '31-01-2024'
      };

      mockRepo.findAll.mockResolvedValue([]);
      mockRepo.count.mockResolvedValue(0);

      await service.searchOperationPlans(searchDto);

      const filters = mockRepo.findAll.mock.calls[0][0] as EnhancedPlanFilters;
      expect(filters.targetDateStart?.toISOString()).toBe('2024-01-01T00:00:00.000Z');
      expect(filters.targetDateEnd?.toISOString()).toBe('2024-01-31T23:59:59.999Z');
    });

    it('should throw ValidationError for invalid date format', async () => {
      const searchDto: SearchOperationPlansDTO = {
        date: '2024-01-15' // Wrong format (YYYY-MM-DD instead of DD-MM-YYYY)
      };

      await expect(service.searchOperationPlans(searchDto))
        .rejects
        .toThrow(ValidationError);
    });

    it('should throw ValidationError when start date is after end date', async () => {
      const searchDto: SearchOperationPlansDTO = {
        startDate: '31-01-2024',
        endDate: '01-01-2024'
      };

      await expect(service.searchOperationPlans(searchDto))
        .rejects
        .toThrow(ValidationError);
      
      try {
        await service.searchOperationPlans(searchDto);
      } catch (error) {
        expect(error).toBeInstanceOf(ValidationError);
        expect((error as ValidationError).field).toBe('dateRange');
        expect((error as ValidationError).message).toContain('Start date must be before or equal to end date');
      }
    });
  });

  describe('Vessel filtering', () => {
    it('should transform vesselId filter correctly', async () => {
      const searchDto: SearchOperationPlansDTO = {
        vesselId: 'IMO9876543'
      };

      mockRepo.findAll.mockResolvedValue([]);
      mockRepo.count.mockResolvedValue(0);

      await service.searchOperationPlans(searchDto);

      const filters = mockRepo.findAll.mock.calls[0][0] as EnhancedPlanFilters;
      expect(filters.vesselId).toBe('IMO9876543');
    });

    it('should trim whitespace from vesselId', async () => {
      const searchDto: SearchOperationPlansDTO = {
        vesselId: '  IMO9876543  '
      };

      mockRepo.findAll.mockResolvedValue([]);
      mockRepo.count.mockResolvedValue(0);

      await service.searchOperationPlans(searchDto);

      const filters = mockRepo.findAll.mock.calls[0][0] as EnhancedPlanFilters;
      expect(filters.vesselId).toBe('IMO9876543');
    });

    it('should transform vesselName filter correctly', async () => {
      const searchDto: SearchOperationPlansDTO = {
        vesselName: 'MAERSK'
      };

      mockRepo.findAll.mockResolvedValue([]);
      mockRepo.count.mockResolvedValue(0);

      await service.searchOperationPlans(searchDto);

      const filters = mockRepo.findAll.mock.calls[0][0] as EnhancedPlanFilters;
      expect(filters.vesselName).toBe('MAERSK');
    });

    it('should trim whitespace from vesselName', async () => {
      const searchDto: SearchOperationPlansDTO = {
        vesselName: '  MAERSK  '
      };

      mockRepo.findAll.mockResolvedValue([]);
      mockRepo.count.mockResolvedValue(0);

      await service.searchOperationPlans(searchDto);

      const filters = mockRepo.findAll.mock.calls[0][0] as EnhancedPlanFilters;
      expect(filters.vesselName).toBe('MAERSK');
    });
  });

  describe('Dock filtering', () => {
    it('should parse comma-separated dock IDs', async () => {
      const searchDto: SearchOperationPlansDTO = {
        dockIds: 'BERTH-A1,BERTH-A2,BERTH-B1'
      };

      mockRepo.findAll.mockResolvedValue([]);
      mockRepo.count.mockResolvedValue(0);

      await service.searchOperationPlans(searchDto);

      const filters = mockRepo.findAll.mock.calls[0][0] as EnhancedPlanFilters;
      expect(filters.dockIds).toEqual(['BERTH-A1', 'BERTH-A2', 'BERTH-B1']);
    });

    it('should trim whitespace from dock IDs', async () => {
      const searchDto: SearchOperationPlansDTO = {
        dockIds: ' BERTH-A1 , BERTH-A2 , BERTH-B1 '
      };

      mockRepo.findAll.mockResolvedValue([]);
      mockRepo.count.mockResolvedValue(0);

      await service.searchOperationPlans(searchDto);

      const filters = mockRepo.findAll.mock.calls[0][0] as EnhancedPlanFilters;
      expect(filters.dockIds).toEqual(['BERTH-A1', 'BERTH-A2', 'BERTH-B1']);
    });

    it('should filter out empty dock IDs', async () => {
      const searchDto: SearchOperationPlansDTO = {
        dockIds: 'BERTH-A1,,BERTH-A2,,'
      };

      mockRepo.findAll.mockResolvedValue([]);
      mockRepo.count.mockResolvedValue(0);

      await service.searchOperationPlans(searchDto);

      const filters = mockRepo.findAll.mock.calls[0][0] as EnhancedPlanFilters;
      expect(filters.dockIds).toEqual(['BERTH-A1', 'BERTH-A2']);
    });
  });

  describe('Status filtering', () => {
    it('should parse comma-separated status values', async () => {
      const searchDto: SearchOperationPlansDTO = {
        statuses: 'PENDING,IN_PROGRESS'
      };

      mockRepo.findAll.mockResolvedValue([]);
      mockRepo.count.mockResolvedValue(0);

      await service.searchOperationPlans(searchDto);

      const filters = mockRepo.findAll.mock.calls[0][0] as EnhancedPlanFilters;
      expect(filters.statuses).toEqual([PlanStatus.PENDING, PlanStatus.IN_PROGRESS]);
    });

    it('should convert status values to uppercase', async () => {
      const searchDto: SearchOperationPlansDTO = {
        statuses: 'pending,in_progress'
      };

      mockRepo.findAll.mockResolvedValue([]);
      mockRepo.count.mockResolvedValue(0);

      await service.searchOperationPlans(searchDto);

      const filters = mockRepo.findAll.mock.calls[0][0] as EnhancedPlanFilters;
      expect(filters.statuses).toEqual([PlanStatus.PENDING, PlanStatus.IN_PROGRESS]);
    });

    it('should throw ValidationError for invalid status values', async () => {
      const searchDto: SearchOperationPlansDTO = {
        statuses: 'PENDING,INVALID_STATUS'
      };

      await expect(service.searchOperationPlans(searchDto))
        .rejects
        .toThrow(ValidationError);
      
      try {
        await service.searchOperationPlans(searchDto);
      } catch (error) {
        expect(error).toBeInstanceOf(ValidationError);
        expect((error as ValidationError).field).toBe('statuses');
        expect((error as ValidationError).message).toContain('Invalid status values');
        expect((error as ValidationError).message).toContain('INVALID_STATUS');
      }
    });

    it('should filter out empty status values', async () => {
      const searchDto: SearchOperationPlansDTO = {
        statuses: 'PENDING,,IN_PROGRESS,,'
      };

      mockRepo.findAll.mockResolvedValue([]);
      mockRepo.count.mockResolvedValue(0);

      await service.searchOperationPlans(searchDto);

      const filters = mockRepo.findAll.mock.calls[0][0] as EnhancedPlanFilters;
      expect(filters.statuses).toEqual([PlanStatus.PENDING, PlanStatus.IN_PROGRESS]);
    });
  });

  describe('Sort options', () => {
    it('should transform sort options correctly', async () => {
      const searchDto: SearchOperationPlansDTO = {
        sortBy: 'vesselName',
        sortOrder: 'desc'
      };

      mockRepo.findAll.mockResolvedValue([]);
      mockRepo.count.mockResolvedValue(0);

      await service.searchOperationPlans(searchDto);

      const pagination = mockRepo.findAll.mock.calls[0][1] as EnhancedPagination;
      expect(pagination.sortBy).toEqual({
        field: 'vesselName',
        order: 'desc'
      });
    });

    it('should default to ascending order when sortOrder is not provided', async () => {
      const searchDto: SearchOperationPlansDTO = {
        sortBy: 'startTime'
      };

      mockRepo.findAll.mockResolvedValue([]);
      mockRepo.count.mockResolvedValue(0);

      await service.searchOperationPlans(searchDto);

      const pagination = mockRepo.findAll.mock.calls[0][1] as EnhancedPagination;
      expect(pagination.sortBy).toEqual({
        field: 'startTime',
        order: 'asc'
      });
    });

    it('should not include sortBy when not provided', async () => {
      const searchDto: SearchOperationPlansDTO = {};

      mockRepo.findAll.mockResolvedValue([]);
      mockRepo.count.mockResolvedValue(0);

      await service.searchOperationPlans(searchDto);

      const pagination = mockRepo.findAll.mock.calls[0][1] as EnhancedPagination;
      expect(pagination.sortBy).toBeUndefined();
    });
  });

  describe('Pagination', () => {
    it('should use default pagination values when not provided', async () => {
      const searchDto: SearchOperationPlansDTO = {};

      mockRepo.findAll.mockResolvedValue([]);
      mockRepo.count.mockResolvedValue(0);

      await service.searchOperationPlans(searchDto);

      const pagination = mockRepo.findAll.mock.calls[0][1] as EnhancedPagination;
      expect(pagination.page).toBe(1);
      expect(pagination.limit).toBe(20);
    });

    it('should use provided pagination values', async () => {
      const searchDto: SearchOperationPlansDTO = {
        page: 3,
        limit: 50
      };

      mockRepo.findAll.mockResolvedValue([]);
      mockRepo.count.mockResolvedValue(0);

      await service.searchOperationPlans(searchDto);

      const pagination = mockRepo.findAll.mock.calls[0][1] as EnhancedPagination;
      expect(pagination.page).toBe(3);
      expect(pagination.limit).toBe(50);
    });

    it('should enforce maximum limit of 100', async () => {
      const searchDto: SearchOperationPlansDTO = {
        limit: 200
      };

      mockRepo.findAll.mockResolvedValue([]);
      mockRepo.count.mockResolvedValue(0);

      await service.searchOperationPlans(searchDto);

      const pagination = mockRepo.findAll.mock.calls[0][1] as EnhancedPagination;
      expect(pagination.limit).toBe(20); // Falls back to default because 200 > 100
    });

    it('should default to page 1 when page is less than 1', async () => {
      const searchDto: SearchOperationPlansDTO = {
        page: 0
      };

      mockRepo.findAll.mockResolvedValue([]);
      mockRepo.count.mockResolvedValue(0);

      await service.searchOperationPlans(searchDto);

      const pagination = mockRepo.findAll.mock.calls[0][1] as EnhancedPagination;
      expect(pagination.page).toBe(1);
    });
  });

  describe('Response structure', () => {
    it('should return paginated results with correct metadata', async () => {
      const searchDto: SearchOperationPlansDTO = {
        page: 2,
        limit: 10
      };

      // Create mock operation plans
      const mockPlans: OperationPlan[] = [];
      for (let i = 0; i < 10; i++) {
        mockPlans.push(new OperationPlan({
          id: new OperationPlanId(`OPL000000${i}`),
          vesselVisitId: `VVN${i}`,
          targetDate: new Date('2024-01-15'),
          metadata: {
            creationDate: new Date(),
            author: 'Test Author',
            authorId: 'USR001',
            algorithmUsed: 'optimal'
          },
          plannedOperations: [{
            operationId: `OP${i}`,
            cargoType: 'CONTAINER',
            quantity: 100,
            estimatedDuration: 3600,
            assignedResources: ['CRANE-01'],
            scheduledStart: new Date('2024-01-15T08:00:00Z'),
            scheduledEnd: new Date('2024-01-15T09:00:00Z')
          }]
        }));
      }

      mockRepo.findAll.mockResolvedValue(mockPlans);
      mockRepo.count.mockResolvedValue(45);

      const result = await service.searchOperationPlans(searchDto);

      expect(result.data).toHaveLength(10);
      expect(result.pagination).toEqual({
        page: 2,
        limit: 10,
        total: 45,
        totalPages: 5
      });
    });

    it('should return empty array when no results found', async () => {
      const searchDto: SearchOperationPlansDTO = {
        date: '15-01-2024'
      };

      mockRepo.findAll.mockResolvedValue([]);
      mockRepo.count.mockResolvedValue(0);

      const result = await service.searchOperationPlans(searchDto);

      expect(result.data).toEqual([]);
      expect(result.pagination).toEqual({
        page: 1,
        limit: 20,
        total: 0,
        totalPages: 0
      });
    });
  });

  describe('Combined filters', () => {
    it('should handle multiple filters simultaneously', async () => {
      const searchDto: SearchOperationPlansDTO = {
        startDate: '01-01-2024',
        endDate: '31-01-2024',
        vesselName: 'MAERSK',
        dockIds: 'BERTH-A1,BERTH-A2',
        statuses: 'PENDING,IN_PROGRESS',
        sortBy: 'startTime',
        sortOrder: 'asc',
        page: 1,
        limit: 20
      };

      mockRepo.findAll.mockResolvedValue([]);
      mockRepo.count.mockResolvedValue(0);

      await service.searchOperationPlans(searchDto);

      const filters = mockRepo.findAll.mock.calls[0][0] as EnhancedPlanFilters;
      expect(filters.targetDateStart).toBeDefined();
      expect(filters.targetDateEnd).toBeDefined();
      expect(filters.vesselName).toBe('MAERSK');
      expect(filters.dockIds).toEqual(['BERTH-A1', 'BERTH-A2']);
      expect(filters.statuses).toEqual([PlanStatus.PENDING, PlanStatus.IN_PROGRESS]);

      const pagination = mockRepo.findAll.mock.calls[0][1] as EnhancedPagination;
      expect(pagination.sortBy).toEqual({
        field: 'startTime',
        order: 'asc'
      });
      expect(pagination.page).toBe(1);
      expect(pagination.limit).toBe(20);
    });
  });

  describe('Logging', () => {
    it('should log search request', async () => {
      const searchDto: SearchOperationPlansDTO = {
        date: '15-01-2024'
      };

      mockRepo.findAll.mockResolvedValue([]);
      mockRepo.count.mockResolvedValue(0);

      await service.searchOperationPlans(searchDto);

      expect(mockLogger.info).toHaveBeenCalledWith(
        'Searching operation plans',
        { searchDto }
      );
    });

    it('should log search completion', async () => {
      const searchDto: SearchOperationPlansDTO = {
        date: '15-01-2024'
      };

      mockRepo.findAll.mockResolvedValue([]);
      mockRepo.count.mockResolvedValue(0);

      await service.searchOperationPlans(searchDto);

      expect(mockLogger.info).toHaveBeenCalledWith(
        'Search completed',
        expect.objectContaining({
          resultCount: 0,
          total: 0,
          page: 1
        })
      );
    });

    it('should log errors', async () => {
      const searchDto: SearchOperationPlansDTO = {
        date: '15-01-2024'
      };

      const error = new Error('Database error');
      mockRepo.findAll.mockRejectedValue(error);

      await expect(service.searchOperationPlans(searchDto))
        .rejects
        .toThrow('Database error');

      expect(mockLogger.error).toHaveBeenCalledWith(
        'Error searching operation plans',
        error,
        { searchDto }
      );
    });
  });
});
