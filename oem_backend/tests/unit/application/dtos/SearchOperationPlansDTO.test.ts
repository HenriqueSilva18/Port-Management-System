/**
 * Unit tests for SearchOperationPlansDTO validation
 * Tests the Joi validation schema for search query parameters
 */

import Joi from 'joi';

// Import the validation schema from the routes file
// Note: In a production setup, we'd extract the schema to a separate file for better testability
// For now, we'll recreate the schema here for testing purposes

const searchQuerySchema = Joi.object({
  // Date range filters (DD-MM-YYYY format)
  startDate: Joi.string()
    .pattern(/^\d{2}-\d{2}-\d{4}$/)
    .message('startDate must be in DD-MM-YYYY format')
    .optional(),
  endDate: Joi.string()
    .pattern(/^\d{2}-\d{2}-\d{4}$/)
    .message('endDate must be in DD-MM-YYYY format')
    .optional(),
  date: Joi.string()
    .pattern(/^\d{2}-\d{2}-\d{4}$/)
    .message('date must be in DD-MM-YYYY format')
    .optional(),
  
  // Vessel filters
  vesselId: Joi.string().optional(),
  vesselName: Joi.string().optional(),
  
  // Dock filters (comma-separated list)
  dockIds: Joi.string().optional(),
  
  // Status filters (comma-separated list)
  statuses: Joi.string()
    .pattern(/^(PENDING|IN_PROGRESS|COMPLETED|DRAFT)(,(PENDING|IN_PROGRESS|COMPLETED|DRAFT))*$/)
    .message('statuses must be comma-separated values from: PENDING, IN_PROGRESS, COMPLETED, DRAFT')
    .optional(),
  
  // Sorting options
  sortBy: Joi.string()
    .valid('startTime', 'vesselName', 'expectedDelay', 'createdAt')
    .optional(),
  sortOrder: Joi.string()
    .valid('asc', 'desc')
    .optional(),
  
  // Pagination
  page: Joi.number().integer().min(1).optional(),
  limit: Joi.number().integer().min(1).max(100).optional(),
  
  // Legacy filters for backward compatibility
  vesselVisitId: Joi.string().optional(),
  createdAfter: Joi.string().isoDate().optional(),
  createdBefore: Joi.string().isoDate().optional()
}).custom((value, helpers) => {
  // Custom validation: if date is provided, startDate and endDate should not be provided
  if (value.date && (value.startDate || value.endDate)) {
    return helpers.message({
      custom: 'Cannot use "date" parameter together with "startDate" or "endDate"'
    });
  }
  
  // Custom validation: validate date format and ensure it's a valid date
  const validateDate = (dateStr: string, fieldName: string) => {
    const parts = dateStr.split('-');
    if (parts.length !== 3) {
      return `${fieldName} must be in DD-MM-YYYY format`;
    }
    
    const day = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10);
    const year = parseInt(parts[2], 10);
    
    // Basic validation
    if (day < 1 || day > 31 || month < 1 || month > 12 || year < 1900 || year > 2100) {
      return `${fieldName} contains an invalid date`;
    }
    
    // Create date object to validate (month is 0-indexed in JS Date)
    const date = new Date(year, month - 1, day);
    if (date.getDate() !== day || date.getMonth() !== month - 1 || date.getFullYear() !== year) {
      return `${fieldName} contains an invalid date`;
    }
    
    return null;
  };
  
  if (value.startDate) {
    const error = validateDate(value.startDate, 'startDate');
    if (error) {
      return helpers.message({ custom: error });
    }
  }
  
  if (value.endDate) {
    const error = validateDate(value.endDate, 'endDate');
    if (error) {
      return helpers.message({ custom: error });
    }
  }
  
  if (value.date) {
    const error = validateDate(value.date, 'date');
    if (error) {
      return helpers.message({ custom: error });
    }
  }
  
  // Validate that startDate is before or equal to endDate
  if (value.startDate && value.endDate) {
    const [startDay, startMonth, startYear] = value.startDate.split('-').map(Number);
    const [endDay, endMonth, endYear] = value.endDate.split('-').map(Number);
    
    const startDate = new Date(startYear, startMonth - 1, startDay);
    const endDate = new Date(endYear, endMonth - 1, endDay);
    
    if (startDate > endDate) {
      return helpers.message({
        custom: 'startDate must be before or equal to endDate'
      });
    }
  }
  
  return value;
});

describe('SearchOperationPlansDTO Validation', () => {
  describe('Date Format Validation (DD-MM-YYYY)', () => {
    it('should accept valid DD-MM-YYYY date format for startDate', () => {
      const result = searchQuerySchema.validate({ startDate: '01-01-2024' });
      expect(result.error).toBeUndefined();
    });

    it('should accept valid DD-MM-YYYY date format for endDate', () => {
      const result = searchQuerySchema.validate({ endDate: '31-12-2024' });
      expect(result.error).toBeUndefined();
    });

    it('should accept valid DD-MM-YYYY date format for date', () => {
      const result = searchQuerySchema.validate({ date: '15-06-2024' });
      expect(result.error).toBeUndefined();
    });

    it('should reject invalid date format (YYYY-MM-DD)', () => {
      const result = searchQuerySchema.validate({ startDate: '2024-01-01' });
      expect(result.error).toBeDefined();
      expect(result.error?.message).toContain('DD-MM-YYYY');
    });

    it('should reject invalid date format (MM/DD/YYYY)', () => {
      const result = searchQuerySchema.validate({ startDate: '01/01/2024' });
      expect(result.error).toBeDefined();
    });

    it('should reject invalid date (32-01-2024)', () => {
      const result = searchQuerySchema.validate({ startDate: '32-01-2024' });
      expect(result.error).toBeDefined();
      expect(result.error?.message).toContain('invalid date');
    });

    it('should reject invalid date (29-02-2023)', () => {
      const result = searchQuerySchema.validate({ startDate: '29-02-2023' });
      expect(result.error).toBeDefined();
    });

    it('should accept valid leap year date (29-02-2024)', () => {
      const result = searchQuerySchema.validate({ startDate: '29-02-2024' });
      expect(result.error).toBeUndefined();
    });
  });

  describe('Date Range Validation', () => {
    it('should accept valid date range', () => {
      const result = searchQuerySchema.validate({
        startDate: '01-01-2024',
        endDate: '31-01-2024'
      });
      expect(result.error).toBeUndefined();
    });

    it('should reject when startDate is after endDate', () => {
      const result = searchQuerySchema.validate({
        startDate: '31-01-2024',
        endDate: '01-01-2024'
      });
      expect(result.error).toBeDefined();
      expect(result.error?.message).toContain('startDate must be before or equal to endDate');
    });

    it('should reject when date is used with startDate', () => {
      const result = searchQuerySchema.validate({
        date: '15-01-2024',
        startDate: '01-01-2024'
      });
      expect(result.error).toBeDefined();
      expect(result.error?.message).toContain('Cannot use "date" parameter together with');
    });

    it('should reject when date is used with endDate', () => {
      const result = searchQuerySchema.validate({
        date: '15-01-2024',
        endDate: '31-01-2024'
      });
      expect(result.error).toBeDefined();
    });
  });

  describe('Vessel Filter Validation', () => {
    it('should accept vesselId filter', () => {
      const result = searchQuerySchema.validate({ vesselId: 'IMO9876543' });
      expect(result.error).toBeUndefined();
    });

    it('should accept vesselName filter', () => {
      const result = searchQuerySchema.validate({ vesselName: 'MAERSK' });
      expect(result.error).toBeUndefined();
    });

    it('should accept both vesselId and vesselName', () => {
      const result = searchQuerySchema.validate({
        vesselId: 'IMO9876543',
        vesselName: 'MAERSK'
      });
      expect(result.error).toBeUndefined();
    });
  });

  describe('Dock Filter Validation', () => {
    it('should accept single dock ID', () => {
      const result = searchQuerySchema.validate({ dockIds: 'BERTH-A1' });
      expect(result.error).toBeUndefined();
    });

    it('should accept comma-separated dock IDs', () => {
      const result = searchQuerySchema.validate({ dockIds: 'BERTH-A1,BERTH-A2,BERTH-B1' });
      expect(result.error).toBeUndefined();
    });
  });

  describe('Status Filter Validation', () => {
    it('should accept valid single status', () => {
      const result = searchQuerySchema.validate({ statuses: 'PENDING' });
      expect(result.error).toBeUndefined();
    });

    it('should accept valid comma-separated statuses', () => {
      const result = searchQuerySchema.validate({ statuses: 'PENDING,IN_PROGRESS,COMPLETED' });
      expect(result.error).toBeUndefined();
    });

    it('should reject invalid status value', () => {
      const result = searchQuerySchema.validate({ statuses: 'INVALID_STATUS' });
      expect(result.error).toBeDefined();
      expect(result.error?.message).toContain('PENDING, IN_PROGRESS, COMPLETED, DRAFT');
    });

    it('should reject mixed valid and invalid statuses', () => {
      const result = searchQuerySchema.validate({ statuses: 'PENDING,INVALID,COMPLETED' });
      expect(result.error).toBeDefined();
    });
  });

  describe('Sorting Validation', () => {
    it('should accept valid sortBy values', () => {
      const validSortBy = ['startTime', 'vesselName', 'expectedDelay', 'createdAt'];
      validSortBy.forEach(sortBy => {
        const result = searchQuerySchema.validate({ sortBy });
        expect(result.error).toBeUndefined();
      });
    });

    it('should reject invalid sortBy value', () => {
      const result = searchQuerySchema.validate({ sortBy: 'invalidField' });
      expect(result.error).toBeDefined();
    });

    it('should accept valid sortOrder values', () => {
      const result1 = searchQuerySchema.validate({ sortOrder: 'asc' });
      const result2 = searchQuerySchema.validate({ sortOrder: 'desc' });
      expect(result1.error).toBeUndefined();
      expect(result2.error).toBeUndefined();
    });

    it('should reject invalid sortOrder value', () => {
      const result = searchQuerySchema.validate({ sortOrder: 'invalid' });
      expect(result.error).toBeDefined();
    });
  });

  describe('Pagination Validation', () => {
    it('should accept valid page number', () => {
      const result = searchQuerySchema.validate({ page: 1 });
      expect(result.error).toBeUndefined();
    });

    it('should reject page number less than 1', () => {
      const result = searchQuerySchema.validate({ page: 0 });
      expect(result.error).toBeDefined();
    });

    it('should accept valid limit', () => {
      const result = searchQuerySchema.validate({ limit: 50 });
      expect(result.error).toBeUndefined();
    });

    it('should reject limit greater than 100', () => {
      const result = searchQuerySchema.validate({ limit: 101 });
      expect(result.error).toBeDefined();
    });

    it('should reject limit less than 1', () => {
      const result = searchQuerySchema.validate({ limit: 0 });
      expect(result.error).toBeDefined();
    });
  });

  describe('Combined Filters', () => {
    it('should accept multiple filters combined', () => {
      const result = searchQuerySchema.validate({
        startDate: '01-01-2024',
        endDate: '31-01-2024',
        vesselName: 'MAERSK',
        dockIds: 'BERTH-A1,BERTH-A2',
        statuses: 'PENDING,IN_PROGRESS',
        sortBy: 'startTime',
        sortOrder: 'asc',
        page: 1,
        limit: 20
      });
      expect(result.error).toBeUndefined();
    });
  });

  describe('Backward Compatibility', () => {
    it('should accept legacy vesselVisitId filter', () => {
      const result = searchQuerySchema.validate({ vesselVisitId: 'VVN0000123' });
      expect(result.error).toBeUndefined();
    });

    it('should accept legacy createdAfter filter', () => {
      const result = searchQuerySchema.validate({ createdAfter: '2024-01-01T00:00:00.000Z' });
      expect(result.error).toBeUndefined();
    });

    it('should accept legacy createdBefore filter', () => {
      const result = searchQuerySchema.validate({ createdBefore: '2024-12-31T23:59:59.999Z' });
      expect(result.error).toBeUndefined();
    });
  });
});
