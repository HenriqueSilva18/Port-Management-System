import { searchOperationPlansQuerySchema } from '../../../../src/api/validation/searchOperationPlansSchema';
import { PlanStatus } from '../../../../src/domain/repositories/IOperationPlanRepository';

describe('searchOperationPlansQuerySchema', () => {
  describe('Date validation', () => {
    it('should accept valid DD-MM-YYYY date format', () => {
      const { error } = searchOperationPlansQuerySchema.validate({
        startDate: '01-01-2024',
        endDate: '31-12-2024'
      });
      expect(error).toBeUndefined();
    });

    it('should reject invalid date format (YYYY-MM-DD)', () => {
      const { error } = searchOperationPlansQuerySchema.validate({
        startDate: '2024-01-01'
      });
      expect(error).toBeDefined();
      expect(error?.message).toContain('DD-MM-YYYY');
    });

    it('should reject invalid date format (MM/DD/YYYY)', () => {
      const { error } = searchOperationPlansQuerySchema.validate({
        date: '01/15/2024'
      });
      expect(error).toBeDefined();
    });

    it('should reject invalid dates (e.g., 32-01-2024)', () => {
      const { error } = searchOperationPlansQuerySchema.validate({
        date: '32-01-2024'
      });
      expect(error).toBeDefined();
      expect(error?.message).toContain('not a valid date');
    });

    it('should reject invalid month (e.g., 15-13-2024)', () => {
      const { error } = searchOperationPlansQuerySchema.validate({
        date: '15-13-2024'
      });
      expect(error).toBeDefined();
      expect(error?.message).toContain('not a valid date');
    });

    it('should reject invalid day for month (e.g., 31-02-2024)', () => {
      const { error } = searchOperationPlansQuerySchema.validate({
        date: '31-02-2024'
      });
      expect(error).toBeDefined();
    });

    it('should accept leap year date (29-02-2024)', () => {
      const { error } = searchOperationPlansQuerySchema.validate({
        date: '29-02-2024'
      });
      expect(error).toBeUndefined();
    });

    it('should reject non-leap year date (29-02-2023)', () => {
      const { error } = searchOperationPlansQuerySchema.validate({
        date: '29-02-2023'
      });
      expect(error).toBeDefined();
    });

    it('should reject when date is used with startDate', () => {
      const { error } = searchOperationPlansQuerySchema.validate({
        date: '01-01-2024',
        startDate: '01-01-2024'
      });
      expect(error).toBeDefined();
      expect(error?.message).toContain('Cannot use "date" parameter together with "startDate" or "endDate"');
    });

    it('should reject when date is used with endDate', () => {
      const { error } = searchOperationPlansQuerySchema.validate({
        date: '01-01-2024',
        endDate: '31-12-2024'
      });
      expect(error).toBeDefined();
      expect(error?.message).toContain('Cannot use "date" parameter together with "startDate" or "endDate"');
    });

    it('should reject when endDate is before startDate', () => {
      const { error } = searchOperationPlansQuerySchema.validate({
        startDate: '31-12-2024',
        endDate: '01-01-2024'
      });
      expect(error).toBeDefined();
      expect(error?.message).toContain('endDate must not be before startDate');
    });

    it('should accept when endDate equals startDate', () => {
      const { error } = searchOperationPlansQuerySchema.validate({
        startDate: '15-06-2024',
        endDate: '15-06-2024'
      });
      expect(error).toBeUndefined();
    });
  });

  describe('Status validation', () => {
    it('should accept valid single status', () => {
      const { error } = searchOperationPlansQuerySchema.validate({
        statuses: 'PENDING'
      });
      expect(error).toBeUndefined();
    });

    it('should accept valid multiple statuses', () => {
      const { error } = searchOperationPlansQuerySchema.validate({
        statuses: 'PENDING,IN_PROGRESS,COMPLETED'
      });
      expect(error).toBeUndefined();
    });

    it('should accept all valid status values', () => {
      const { error } = searchOperationPlansQuerySchema.validate({
        statuses: 'PENDING,IN_PROGRESS,COMPLETED,DRAFT'
      });
      expect(error).toBeUndefined();
    });

    it('should reject invalid status value', () => {
      const { error } = searchOperationPlansQuerySchema.validate({
        statuses: 'INVALID_STATUS'
      });
      expect(error).toBeDefined();
      expect(error?.message).toContain('Invalid status value');
    });

    it('should reject when one status in list is invalid', () => {
      const { error } = searchOperationPlansQuerySchema.validate({
        statuses: 'PENDING,INVALID,COMPLETED'
      });
      expect(error).toBeDefined();
      expect(error?.message).toContain('Invalid status value');
    });

    it('should handle status values with whitespace', () => {
      const { error } = searchOperationPlansQuerySchema.validate({
        statuses: 'PENDING, IN_PROGRESS, COMPLETED'
      });
      expect(error).toBeUndefined();
    });
  });

  describe('Pagination validation', () => {
    it('should accept valid page number', () => {
      const { error, value } = searchOperationPlansQuerySchema.validate({
        page: 1
      });
      expect(error).toBeUndefined();
      expect(value.page).toBe(1);
    });

    it('should reject page number less than 1', () => {
      const { error } = searchOperationPlansQuerySchema.validate({
        page: 0
      });
      expect(error).toBeDefined();
      expect(error?.message).toContain('page must be at least 1');
    });

    it('should reject negative page number', () => {
      const { error } = searchOperationPlansQuerySchema.validate({
        page: -1
      });
      expect(error).toBeDefined();
    });

    it('should accept valid limit', () => {
      const { error, value } = searchOperationPlansQuerySchema.validate({
        limit: 50
      });
      expect(error).toBeUndefined();
      expect(value.limit).toBe(50);
    });

    it('should reject limit greater than 100', () => {
      const { error } = searchOperationPlansQuerySchema.validate({
        limit: 101
      });
      expect(error).toBeDefined();
      expect(error?.message).toContain('limit must not exceed 100');
    });

    it('should reject limit less than 1', () => {
      const { error } = searchOperationPlansQuerySchema.validate({
        limit: 0
      });
      expect(error).toBeDefined();
      expect(error?.message).toContain('limit must be at least 1');
    });

    it('should apply default values for page and limit', () => {
      const { error, value } = searchOperationPlansQuerySchema.validate({});
      expect(error).toBeUndefined();
      expect(value.page).toBe(1);
      expect(value.limit).toBe(20);
    });

    it('should reject non-integer page', () => {
      const { error } = searchOperationPlansQuerySchema.validate({
        page: 1.5
      });
      expect(error).toBeDefined();
      expect(error?.message).toContain('page must be an integer');
    });

    it('should reject non-integer limit', () => {
      const { error } = searchOperationPlansQuerySchema.validate({
        limit: 20.7
      });
      expect(error).toBeDefined();
      expect(error?.message).toContain('limit must be an integer');
    });
  });

  describe('Sort validation', () => {
    it('should accept valid sortBy values', () => {
      const validSortBy = ['startTime', 'vesselName', 'expectedDelay', 'createdAt'];
      
      validSortBy.forEach(sortBy => {
        const { error } = searchOperationPlansQuerySchema.validate({ sortBy });
        expect(error).toBeUndefined();
      });
    });

    it('should reject invalid sortBy value', () => {
      const { error } = searchOperationPlansQuerySchema.validate({
        sortBy: 'invalidField'
      });
      expect(error).toBeDefined();
      expect(error?.message).toContain('sortBy must be one of');
    });

    it('should accept valid sortOrder values', () => {
      const { error: ascError } = searchOperationPlansQuerySchema.validate({
        sortOrder: 'asc'
      });
      expect(ascError).toBeUndefined();

      const { error: descError } = searchOperationPlansQuerySchema.validate({
        sortOrder: 'desc'
      });
      expect(descError).toBeUndefined();
    });

    it('should reject invalid sortOrder value', () => {
      const { error } = searchOperationPlansQuerySchema.validate({
        sortOrder: 'ascending'
      });
      expect(error).toBeDefined();
      expect(error?.message).toContain('sortOrder must be either asc or desc');
    });
  });

  describe('Vessel filters validation', () => {
    it('should accept vesselId', () => {
      const { error } = searchOperationPlansQuerySchema.validate({
        vesselId: 'IMO9876543'
      });
      expect(error).toBeUndefined();
    });

    it('should accept vesselName', () => {
      const { error } = searchOperationPlansQuerySchema.validate({
        vesselName: 'MAERSK ESSEX'
      });
      expect(error).toBeUndefined();
    });

    it('should trim vesselId whitespace', () => {
      const { error, value } = searchOperationPlansQuerySchema.validate({
        vesselId: '  IMO9876543  '
      });
      expect(error).toBeUndefined();
      expect(value.vesselId).toBe('IMO9876543');
    });

    it('should trim vesselName whitespace', () => {
      const { error, value } = searchOperationPlansQuerySchema.validate({
        vesselName: '  MAERSK  '
      });
      expect(error).toBeUndefined();
      expect(value.vesselName).toBe('MAERSK');
    });
  });

  describe('Dock filters validation', () => {
    it('should accept single dock ID', () => {
      const { error } = searchOperationPlansQuerySchema.validate({
        dockIds: 'BERTH-A1'
      });
      expect(error).toBeUndefined();
    });

    it('should accept multiple dock IDs', () => {
      const { error } = searchOperationPlansQuerySchema.validate({
        dockIds: 'BERTH-A1,BERTH-A2,BERTH-B1'
      });
      expect(error).toBeUndefined();
    });

    it('should trim dockIds whitespace', () => {
      const { error, value } = searchOperationPlansQuerySchema.validate({
        dockIds: '  BERTH-A1,BERTH-A2  '
      });
      expect(error).toBeUndefined();
      expect(value.dockIds).toBe('BERTH-A1,BERTH-A2');
    });
  });

  describe('Combined filters validation', () => {
    it('should accept all valid filters together', () => {
      const { error } = searchOperationPlansQuerySchema.validate({
        startDate: '01-01-2024',
        endDate: '31-12-2024',
        vesselId: 'IMO9876543',
        vesselName: 'MAERSK',
        dockIds: 'BERTH-A1,BERTH-A2',
        statuses: 'PENDING,IN_PROGRESS',
        sortBy: 'startTime',
        sortOrder: 'asc',
        page: 2,
        limit: 50
      });
      expect(error).toBeUndefined();
    });

    it('should accept empty query (all optional)', () => {
      const { error, value } = searchOperationPlansQuerySchema.validate({});
      expect(error).toBeUndefined();
      expect(value.page).toBe(1);
      expect(value.limit).toBe(20);
    });
  });
});
