import { OperationPlanRepository } from '@infrastructure/persistence/mongoose/repositories/OperationPlanRepository';
import { EnhancedPlanFilters, PlanStatus } from '@domain/repositories/IOperationPlanRepository';

/**
 * Unit tests for OperationPlanRepository
 * Tests the buildEnhancedQuery method logic
 */
describe('OperationPlanRepository - buildEnhancedQuery', () => {
  let repository: OperationPlanRepository;

  beforeEach(() => {
    repository = new OperationPlanRepository();
  });

  /**
   * Test helper to access private buildEnhancedQuery method
   */
  const buildQuery = (filters?: EnhancedPlanFilters): any => {
    // Access private method through type assertion
    return (repository as any).buildEnhancedQuery(filters);
  };

  describe('Date range filtering', () => {
    it('should build query with targetDateStart', () => {
      const startDate = new Date('2024-01-01');
      const filters: EnhancedPlanFilters = {
        targetDateStart: startDate
      };

      const query = buildQuery(filters);

      expect(query.targetDate).toBeDefined();
      expect(query.targetDate.$gte).toEqual(startDate);
    });

    it('should build query with targetDateEnd', () => {
      const endDate = new Date('2024-01-31');
      const filters: EnhancedPlanFilters = {
        targetDateEnd: endDate
      };

      const query = buildQuery(filters);

      expect(query.targetDate).toBeDefined();
      expect(query.targetDate.$lte).toEqual(endDate);
    });

    it('should build query with both targetDateStart and targetDateEnd', () => {
      const startDate = new Date('2024-01-01');
      const endDate = new Date('2024-01-31');
      const filters: EnhancedPlanFilters = {
        targetDateStart: startDate,
        targetDateEnd: endDate
      };

      const query = buildQuery(filters);

      expect(query.targetDate).toBeDefined();
      expect(query.targetDate.$gte).toEqual(startDate);
      expect(query.targetDate.$lte).toEqual(endDate);
    });
  });

  describe('Vessel filtering', () => {
    it('should build query with exact vessel ID', () => {
      const vesselId = 'IMO9876543';
      const filters: EnhancedPlanFilters = {
        vesselId
      };

      const query = buildQuery(filters);

      expect(query['vvnSummaries.vesselId']).toEqual(vesselId);
    });

    it('should build query with partial vessel name (case-insensitive)', () => {
      const vesselName = 'MAERSK';
      const filters: EnhancedPlanFilters = {
        vesselName
      };

      const query = buildQuery(filters);

      expect(query['vvnSummaries.vesselName']).toBeDefined();
      expect(query['vvnSummaries.vesselName'].$regex).toEqual(vesselName);
      expect(query['vvnSummaries.vesselName'].$options).toEqual('i');
    });

    it('should build query with both vessel ID and vessel name', () => {
      const vesselId = 'IMO9876543';
      const vesselName = 'MAERSK';
      const filters: EnhancedPlanFilters = {
        vesselId,
        vesselName
      };

      const query = buildQuery(filters);

      expect(query['vvnSummaries.vesselId']).toEqual(vesselId);
      expect(query['vvnSummaries.vesselName'].$regex).toEqual(vesselName);
    });
  });

  describe('Dock filtering', () => {
    it('should build query with single dock ID', () => {
      const dockIds = ['BERTH-A1'];
      const filters: EnhancedPlanFilters = {
        dockIds
      };

      const query = buildQuery(filters);

      expect(query['vvnSummaries.berthId']).toBeDefined();
      expect(query['vvnSummaries.berthId'].$in).toEqual(dockIds);
    });

    it('should build query with multiple dock IDs', () => {
      const dockIds = ['BERTH-A1', 'BERTH-A2', 'BERTH-B1'];
      const filters: EnhancedPlanFilters = {
        dockIds
      };

      const query = buildQuery(filters);

      expect(query['vvnSummaries.berthId']).toBeDefined();
      expect(query['vvnSummaries.berthId'].$in).toEqual(dockIds);
    });

    it('should not add dock filter when dockIds is empty array', () => {
      const filters: EnhancedPlanFilters = {
        dockIds: []
      };

      const query = buildQuery(filters);

      expect(query['vvnSummaries.berthId']).toBeUndefined();
    });
  });

  describe('Status filtering', () => {
    it('should build query with single status', () => {
      const statuses = [PlanStatus.PENDING];
      const filters: EnhancedPlanFilters = {
        statuses
      };

      const query = buildQuery(filters);

      expect(query.status).toBeDefined();
      expect(query.status.$in).toEqual(statuses);
    });

    it('should build query with multiple statuses', () => {
      const statuses = [PlanStatus.PENDING, PlanStatus.IN_PROGRESS, PlanStatus.COMPLETED];
      const filters: EnhancedPlanFilters = {
        statuses
      };

      const query = buildQuery(filters);

      expect(query.status).toBeDefined();
      expect(query.status.$in).toEqual(statuses);
    });

    it('should not add status filter when statuses is empty array', () => {
      const filters: EnhancedPlanFilters = {
        statuses: []
      };

      const query = buildQuery(filters);

      expect(query.status).toBeUndefined();
    });
  });

  describe('Combined filters', () => {
    it('should build query with all filter types', () => {
      const startDate = new Date('2024-01-01');
      const endDate = new Date('2024-01-31');
      const vesselId = 'IMO9876543';
      const vesselName = 'MAERSK';
      const dockIds = ['BERTH-A1', 'BERTH-A2'];
      const statuses = [PlanStatus.PENDING, PlanStatus.IN_PROGRESS];

      const filters: EnhancedPlanFilters = {
        targetDateStart: startDate,
        targetDateEnd: endDate,
        vesselId,
        vesselName,
        dockIds,
        statuses
      };

      const query = buildQuery(filters);

      // Verify all filters are present
      expect(query.targetDate.$gte).toEqual(startDate);
      expect(query.targetDate.$lte).toEqual(endDate);
      expect(query['vvnSummaries.vesselId']).toEqual(vesselId);
      expect(query['vvnSummaries.vesselName'].$regex).toEqual(vesselName);
      expect(query['vvnSummaries.berthId'].$in).toEqual(dockIds);
      expect(query.status.$in).toEqual(statuses);
    });

    it('should include base filters from PlanFilters', () => {
      const vesselVisitId = 'VVN0000123';
      const createdAfter = new Date('2024-01-01');
      const createdBefore = new Date('2024-01-31');
      const vesselId = 'IMO9876543';

      const filters: EnhancedPlanFilters = {
        vesselVisitId,
        createdAfter,
        createdBefore,
        vesselId
      };

      const query = buildQuery(filters);

      // Verify base filters
      expect(query.vesselVisitId).toEqual(vesselVisitId);
      expect(query.createdAt.$gte).toEqual(createdAfter);
      expect(query.createdAt.$lte).toEqual(createdBefore);
      
      // Verify enhanced filters
      expect(query['vvnSummaries.vesselId']).toEqual(vesselId);
    });
  });

  describe('Empty filters', () => {
    it('should return empty query when no filters provided', () => {
      const query = buildQuery();

      expect(query).toEqual({});
    });

    it('should return empty query when filters object is empty', () => {
      const filters: EnhancedPlanFilters = {};

      const query = buildQuery(filters);

      expect(query).toEqual({});
    });
  });
});

/**
 * Unit tests for OperationPlanRepository - buildSortOptions
 * Tests the sorting logic for various fields and directions
 */
describe('OperationPlanRepository - buildSortOptions', () => {
  let repository: OperationPlanRepository;

  beforeEach(() => {
    repository = new OperationPlanRepository();
  });

  /**
   * Test helper to access private buildSortOptions method
   */
  const buildSort = (pagination?: any): any => {
    // Access private method through type assertion
    return (repository as any).buildSortOptions(pagination);
  };

  describe('Sort by startTime', () => {
    it('should sort by startTime ascending when specified', () => {
      const pagination = {
        page: 1,
        limit: 20,
        sortBy: {
          field: 'startTime',
          order: 'asc'
        }
      };

      const sortOptions = buildSort(pagination);

      expect(sortOptions).toEqual({ 'plannedOperations.scheduledStart': 1 });
    });

    it('should sort by startTime descending when specified', () => {
      const pagination = {
        page: 1,
        limit: 20,
        sortBy: {
          field: 'startTime',
          order: 'desc'
        }
      };

      const sortOptions = buildSort(pagination);

      expect(sortOptions).toEqual({ 'plannedOperations.scheduledStart': -1 });
    });
  });

  describe('Sort by vesselName', () => {
    it('should sort by vesselName ascending when specified', () => {
      const pagination = {
        page: 1,
        limit: 20,
        sortBy: {
          field: 'vesselName',
          order: 'asc'
        }
      };

      const sortOptions = buildSort(pagination);

      expect(sortOptions).toEqual({ 'vvnSummaries.vesselName': 1 });
    });

    it('should sort by vesselName descending when specified', () => {
      const pagination = {
        page: 1,
        limit: 20,
        sortBy: {
          field: 'vesselName',
          order: 'desc'
        }
      };

      const sortOptions = buildSort(pagination);

      expect(sortOptions).toEqual({ 'vvnSummaries.vesselName': -1 });
    });
  });

  describe('Sort by createdAt', () => {
    it('should sort by createdAt ascending when specified', () => {
      const pagination = {
        page: 1,
        limit: 20,
        sortBy: {
          field: 'createdAt',
          order: 'asc'
        }
      };

      const sortOptions = buildSort(pagination);

      expect(sortOptions).toEqual({ createdAt: 1 });
    });

    it('should sort by createdAt descending when specified', () => {
      const pagination = {
        page: 1,
        limit: 20,
        sortBy: {
          field: 'createdAt',
          order: 'desc'
        }
      };

      const sortOptions = buildSort(pagination);

      expect(sortOptions).toEqual({ createdAt: -1 });
    });
  });

  describe('Sort by expectedDelay', () => {
    it('should fallback to createdAt when sorting by expectedDelay', () => {
      const pagination = {
        page: 1,
        limit: 20,
        sortBy: {
          field: 'expectedDelay',
          order: 'asc'
        }
      };

      const sortOptions = buildSort(pagination);

      // expectedDelay is not yet implemented, so it falls back to createdAt
      expect(sortOptions).toEqual({ createdAt: 1 });
    });
  });

  describe('Default sorting', () => {
    it('should default to startTime ascending when no sort specified', () => {
      const sortOptions = buildSort();

      expect(sortOptions).toEqual({ 'plannedOperations.scheduledStart': 1 });
    });

    it('should default to startTime ascending when pagination has no sortBy', () => {
      const pagination = {
        page: 1,
        limit: 20
      };

      const sortOptions = buildSort(pagination);

      expect(sortOptions).toEqual({ 'plannedOperations.scheduledStart': 1 });
    });

    it('should default to startTime ascending for invalid sort field', () => {
      const pagination = {
        page: 1,
        limit: 20,
        sortBy: {
          field: 'invalidField',
          order: 'asc'
        }
      };

      const sortOptions = buildSort(pagination);

      expect(sortOptions).toEqual({ 'plannedOperations.scheduledStart': 1 });
    });
  });

  describe('Sort order handling', () => {
    it('should treat any non-desc order as ascending', () => {
      const pagination = {
        page: 1,
        limit: 20,
        sortBy: {
          field: 'startTime',
          order: 'ascending' // Invalid value, should default to asc
        }
      };

      const sortOptions = buildSort(pagination);

      expect(sortOptions).toEqual({ 'plannedOperations.scheduledStart': 1 });
    });
  });
});
