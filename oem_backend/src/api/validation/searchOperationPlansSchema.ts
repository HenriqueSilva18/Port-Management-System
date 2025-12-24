import Joi from 'joi';
import { PlanStatus } from '../../domain/repositories/IOperationPlanRepository';

/**
 * Custom Joi validator for DD-MM-YYYY date format
 * Validates that the date string matches the format and represents a valid date
 */
const ddmmyyyyDateValidator = (value: string, helpers: Joi.CustomHelpers) => {
  // Check format with regex
  const dateRegex = /^\d{2}-\d{2}-\d{4}$/;
  if (!dateRegex.test(value)) {
    return helpers.error('string.pattern.base', {
      message: 'Date must be in DD-MM-YYYY format'
    });
  }

  // Parse and validate the date
  const [day, month, year] = value.split('-').map(Number);
  
  // Check if month is valid
  if (month < 1 || month > 12) {
    return helpers.error('date.invalid', {
      message: 'Invalid month in date'
    });
  }

  // Check if day is valid for the given month and year
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return helpers.error('date.invalid', {
      message: 'Invalid date'
    });
  }

  return value;
};

/**
 * Joi schema for validating SearchOperationPlansDTO query parameters
 * Validates date format (DD-MM-YYYY), status enum values, pagination parameters, and sort parameters
 */
export const searchOperationPlansQuerySchema = Joi.object({
  // Date range filters (DD-MM-YYYY format)
  startDate: Joi.string()
    .custom(ddmmyyyyDateValidator, 'DD-MM-YYYY date validation')
    .optional()
    .messages({
      'string.pattern.base': 'startDate must be in DD-MM-YYYY format',
      'date.invalid': 'startDate is not a valid date'
    }),
  
  endDate: Joi.string()
    .custom(ddmmyyyyDateValidator, 'DD-MM-YYYY date validation')
    .optional()
    .messages({
      'string.pattern.base': 'endDate must be in DD-MM-YYYY format',
      'date.invalid': 'endDate is not a valid date'
    }),
  
  date: Joi.string()
    .custom(ddmmyyyyDateValidator, 'DD-MM-YYYY date validation')
    .optional()
    .messages({
      'string.pattern.base': 'date must be in DD-MM-YYYY format',
      'date.invalid': 'date is not a valid date'
    }),
  
  // Vessel filters
  vesselId: Joi.string()
    .trim()
    .optional()
    .messages({
      'string.base': 'vesselId must be a string'
    }),
  
  vesselName: Joi.string()
    .trim()
    .optional()
    .messages({
      'string.base': 'vesselName must be a string'
    }),
  
  // Dock filters (comma-separated list)
  dockIds: Joi.string()
    .trim()
    .optional()
    .messages({
      'string.base': 'dockIds must be a comma-separated string'
    }),
  
  // Status filters (comma-separated list)
  statuses: Joi.string()
    .trim()
    .optional()
    .custom((value: string, helpers: Joi.CustomHelpers) => {
      const statusArray = value.split(',').map(s => s.trim());
      const validStatuses = Object.values(PlanStatus);
      
      const invalidStatuses = statusArray.filter(
        status => !validStatuses.includes(status as PlanStatus)
      );
      
      if (invalidStatuses.length > 0) {
        return helpers.error('any.invalid', {
          message: `Invalid status value(s): ${invalidStatuses.join(', ')}. Allowed values: ${validStatuses.join(', ')}`
        });
      }
      
      return value;
    })
    .messages({
      'string.base': 'statuses must be a comma-separated string',
      'any.invalid': 'Invalid status value(s)'
    }),
  
  // Sorting options
  sortBy: Joi.string()
    .valid('startTime', 'vesselName', 'expectedDelay', 'createdAt')
    .optional()
    .messages({
      'any.only': 'sortBy must be one of: startTime, vesselName, expectedDelay, createdAt'
    }),
  
  sortOrder: Joi.string()
    .valid('asc', 'desc')
    .optional()
    .messages({
      'any.only': 'sortOrder must be either asc or desc'
    }),
  
  // Pagination parameters
  page: Joi.number()
    .integer()
    .min(1)
    .optional()
    .default(1)
    .messages({
      'number.base': 'page must be a number',
      'number.integer': 'page must be an integer',
      'number.min': 'page must be at least 1'
    }),
  
  limit: Joi.number()
    .integer()
    .min(1)
    .max(100)
    .optional()
    .default(20)
    .messages({
      'number.base': 'limit must be a number',
      'number.integer': 'limit must be an integer',
      'number.min': 'limit must be at least 1',
      'number.max': 'limit must not exceed 100'
    })
})
  .custom((value, helpers) => {
    // Validate that if date is provided, startDate and endDate should not be provided
    if (value.date && (value.startDate || value.endDate)) {
      return helpers.error('object.conflict', {
        message: 'Cannot use "date" parameter together with "startDate" or "endDate"'
      });
    }
    
    // Validate that endDate is not before startDate
    if (value.startDate && value.endDate) {
      const [startDay, startMonth, startYear] = value.startDate.split('-').map(Number);
      const [endDay, endMonth, endYear] = value.endDate.split('-').map(Number);
      
      const startDate = new Date(startYear, startMonth - 1, startDay);
      const endDate = new Date(endYear, endMonth - 1, endDay);
      
      if (endDate < startDate) {
        return helpers.error('date.range', {
          message: 'endDate must not be before startDate'
        });
      }
    }
    
    return value;
  })
  .messages({
    'object.conflict': 'Cannot use "date" parameter together with "startDate" or "endDate"',
    'date.range': 'endDate must not be before startDate'
  });
