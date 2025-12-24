import { ValidationError } from '../errors';

/**
 * Date parsing utility for DD-MM-YYYY format
 * Used for parsing date query parameters in the Operation Plan search API
 */

const DATE_FORMAT_REGEX = /^(\d{2})-(\d{2})-(\d{4})$/;

/**
 * Parses a date string in DD-MM-YYYY format to a Date object
 * 
 * @param dateString - Date string in DD-MM-YYYY format
 * @param fieldName - Name of the field being parsed (for error messages)
 * @returns Date object representing the parsed date (set to start of day in UTC)
 * @throws ValidationError if the date format is invalid or the date is not valid
 * 
 * @example
 * parseDateDDMMYYYY('15-01-2024', 'startDate') // Returns Date object for 2024-01-15T00:00:00.000Z
 * parseDateDDMMYYYY('32-01-2024', 'date') // Throws ValidationError
 * parseDateDDMMYYYY('2024-01-15', 'date') // Throws ValidationError (wrong format)
 */
export function parseDateDDMMYYYY(dateString: string, fieldName: string = 'date'): Date {
  // Check if the string matches the expected format
  const match = dateString.match(DATE_FORMAT_REGEX);
  
  if (!match) {
    throw new ValidationError(
      fieldName,
      `Invalid date format for ${fieldName}. Expected DD-MM-YYYY format (e.g., 15-01-2024)`
    );
  }

  const [, dayStr, monthStr, yearStr] = match;
  
  const day = parseInt(dayStr, 10);
  const month = parseInt(monthStr, 10);
  const year = parseInt(yearStr, 10);

  // Validate month range
  if (month < 1 || month > 12) {
    throw new ValidationError(
      fieldName,
      `Invalid month in ${fieldName}. Month must be between 01 and 12`
    );
  }

  // Validate day range (basic check)
  if (day < 1 || day > 31) {
    throw new ValidationError(
      fieldName,
      `Invalid day in ${fieldName}. Day must be between 01 and 31`
    );
  }

  // Create date object (month is 0-indexed in JavaScript Date)
  // Using UTC to avoid timezone issues
  const date = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));

  // Validate that the date is actually valid (e.g., not 31-02-2024)
  // JavaScript Date will roll over invalid dates, so we check if the components match
  if (
    date.getUTCDate() !== day ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCFullYear() !== year
  ) {
    throw new ValidationError(
      fieldName,
      `Invalid date in ${fieldName}. The date ${dateString} does not exist`
    );
  }

  return date;
}

/**
 * Validates if a string is in DD-MM-YYYY format without parsing
 * 
 * @param dateString - Date string to validate
 * @returns true if the format is valid, false otherwise
 * 
 * @example
 * isValidDateFormat('15-01-2024') // Returns true
 * isValidDateFormat('2024-01-15') // Returns false
 * isValidDateFormat('32-01-2024') // Returns true (format is valid, but date itself is not)
 */
export function isValidDateFormat(dateString: string): boolean {
  return DATE_FORMAT_REGEX.test(dateString);
}

/**
 * Formats a Date object to DD-MM-YYYY string
 * 
 * @param date - Date object to format
 * @returns Date string in DD-MM-YYYY format
 * 
 * @example
 * formatDateDDMMYYYY(new Date('2024-01-15')) // Returns '15-01-2024'
 */
export function formatDateDDMMYYYY(date: Date): string {
  const day = date.getUTCDate().toString().padStart(2, '0');
  const month = (date.getUTCMonth() + 1).toString().padStart(2, '0');
  const year = date.getUTCFullYear();
  
  return `${day}-${month}-${year}`;
}
