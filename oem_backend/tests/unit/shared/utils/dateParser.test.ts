import { parseDateDDMMYYYY, isValidDateFormat, formatDateDDMMYYYY } from '../../../../src/shared/utils/dateParser';
import { ValidationError } from '../../../../src/shared/errors';

describe('dateParser utility', () => {
  describe('parseDateDDMMYYYY', () => {
    describe('valid dates', () => {
      it('should parse a valid date in DD-MM-YYYY format', () => {
        const result = parseDateDDMMYYYY('15-01-2024', 'testDate');
        
        expect(result).toBeInstanceOf(Date);
        expect(result.getUTCFullYear()).toBe(2024);
        expect(result.getUTCMonth()).toBe(0); // January is 0
        expect(result.getUTCDate()).toBe(15);
        expect(result.getUTCHours()).toBe(0);
        expect(result.getUTCMinutes()).toBe(0);
        expect(result.getUTCSeconds()).toBe(0);
        expect(result.getUTCMilliseconds()).toBe(0);
      });

      it('should parse first day of month', () => {
        const result = parseDateDDMMYYYY('01-06-2024', 'date');
        
        expect(result.getUTCDate()).toBe(1);
        expect(result.getUTCMonth()).toBe(5); // June
        expect(result.getUTCFullYear()).toBe(2024);
      });

      it('should parse last day of month (31 days)', () => {
        const result = parseDateDDMMYYYY('31-12-2024', 'date');
        
        expect(result.getUTCDate()).toBe(31);
        expect(result.getUTCMonth()).toBe(11); // December
        expect(result.getUTCFullYear()).toBe(2024);
      });

      it('should parse last day of February in non-leap year', () => {
        const result = parseDateDDMMYYYY('28-02-2023', 'date');
        
        expect(result.getUTCDate()).toBe(28);
        expect(result.getUTCMonth()).toBe(1); // February
        expect(result.getUTCFullYear()).toBe(2023);
      });

      it('should parse last day of February in leap year', () => {
        const result = parseDateDDMMYYYY('29-02-2024', 'date');
        
        expect(result.getUTCDate()).toBe(29);
        expect(result.getUTCMonth()).toBe(1); // February
        expect(result.getUTCFullYear()).toBe(2024);
      });

      it('should parse dates with leading zeros', () => {
        const result = parseDateDDMMYYYY('05-03-2024', 'date');
        
        expect(result.getUTCDate()).toBe(5);
        expect(result.getUTCMonth()).toBe(2); // March
        expect(result.getUTCFullYear()).toBe(2024);
      });
    });

    describe('invalid format', () => {
      it('should throw ValidationError for YYYY-MM-DD format', () => {
        expect(() => parseDateDDMMYYYY('2024-01-15', 'date'))
          .toThrow(ValidationError);
        
        try {
          parseDateDDMMYYYY('2024-01-15', 'date');
        } catch (error) {
          expect(error).toBeInstanceOf(ValidationError);
          expect((error as ValidationError).field).toBe('date');
          expect((error as ValidationError).message).toContain('Invalid date format');
          expect((error as ValidationError).message).toContain('DD-MM-YYYY');
        }
      });

      it('should throw ValidationError for MM-DD-YYYY format', () => {
        expect(() => parseDateDDMMYYYY('01-15-2024', 'startDate'))
          .toThrow(ValidationError);
      });

      it('should throw ValidationError for single digit day without leading zero', () => {
        expect(() => parseDateDDMMYYYY('5-01-2024', 'date'))
          .toThrow(ValidationError);
      });

      it('should throw ValidationError for single digit month without leading zero', () => {
        expect(() => parseDateDDMMYYYY('15-1-2024', 'date'))
          .toThrow(ValidationError);
      });

      it('should throw ValidationError for date with slashes', () => {
        expect(() => parseDateDDMMYYYY('15/01/2024', 'date'))
          .toThrow(ValidationError);
      });

      it('should throw ValidationError for date with dots', () => {
        expect(() => parseDateDDMMYYYY('15.01.2024', 'date'))
          .toThrow(ValidationError);
      });

      it('should throw ValidationError for empty string', () => {
        expect(() => parseDateDDMMYYYY('', 'date'))
          .toThrow(ValidationError);
      });

      it('should throw ValidationError for non-date string', () => {
        expect(() => parseDateDDMMYYYY('not-a-date', 'date'))
          .toThrow(ValidationError);
      });

      it('should throw ValidationError for two-digit year', () => {
        expect(() => parseDateDDMMYYYY('15-01-24', 'date'))
          .toThrow(ValidationError);
      });
    });

    describe('invalid date values', () => {
      it('should throw ValidationError for day 32', () => {
        expect(() => parseDateDDMMYYYY('32-01-2024', 'date'))
          .toThrow(ValidationError);
        
        try {
          parseDateDDMMYYYY('32-01-2024', 'date');
        } catch (error) {
          expect(error).toBeInstanceOf(ValidationError);
          expect((error as ValidationError).message).toContain('Invalid day');
        }
      });

      it('should throw ValidationError for day 0', () => {
        expect(() => parseDateDDMMYYYY('00-01-2024', 'date'))
          .toThrow(ValidationError);
      });

      it('should throw ValidationError for month 13', () => {
        expect(() => parseDateDDMMYYYY('15-13-2024', 'date'))
          .toThrow(ValidationError);
        
        try {
          parseDateDDMMYYYY('15-13-2024', 'date');
        } catch (error) {
          expect(error).toBeInstanceOf(ValidationError);
          expect((error as ValidationError).message).toContain('Invalid month');
        }
      });

      it('should throw ValidationError for month 0', () => {
        expect(() => parseDateDDMMYYYY('15-00-2024', 'date'))
          .toThrow(ValidationError);
      });

      it('should throw ValidationError for February 30', () => {
        expect(() => parseDateDDMMYYYY('30-02-2024', 'date'))
          .toThrow(ValidationError);
        
        try {
          parseDateDDMMYYYY('30-02-2024', 'date');
        } catch (error) {
          expect(error).toBeInstanceOf(ValidationError);
          expect((error as ValidationError).message).toContain('does not exist');
        }
      });

      it('should throw ValidationError for February 29 in non-leap year', () => {
        expect(() => parseDateDDMMYYYY('29-02-2023', 'date'))
          .toThrow(ValidationError);
      });

      it('should throw ValidationError for April 31', () => {
        expect(() => parseDateDDMMYYYY('31-04-2024', 'date'))
          .toThrow(ValidationError);
      });

      it('should throw ValidationError for June 31', () => {
        expect(() => parseDateDDMMYYYY('31-06-2024', 'date'))
          .toThrow(ValidationError);
      });

      it('should throw ValidationError for September 31', () => {
        expect(() => parseDateDDMMYYYY('31-09-2024', 'date'))
          .toThrow(ValidationError);
      });

      it('should throw ValidationError for November 31', () => {
        expect(() => parseDateDDMMYYYY('31-11-2024', 'date'))
          .toThrow(ValidationError);
      });
    });

    describe('field name parameter', () => {
      it('should use provided field name in error message', () => {
        try {
          parseDateDDMMYYYY('invalid', 'startDate');
        } catch (error) {
          expect(error).toBeInstanceOf(ValidationError);
          expect((error as ValidationError).field).toBe('startDate');
          expect((error as ValidationError).message).toContain('startDate');
        }
      });

      it('should use default field name "date" when not provided', () => {
        try {
          parseDateDDMMYYYY('invalid');
        } catch (error) {
          expect(error).toBeInstanceOf(ValidationError);
          expect((error as ValidationError).field).toBe('date');
        }
      });
    });
  });

  describe('isValidDateFormat', () => {
    it('should return true for valid DD-MM-YYYY format', () => {
      expect(isValidDateFormat('15-01-2024')).toBe(true);
      expect(isValidDateFormat('01-12-2024')).toBe(true);
      expect(isValidDateFormat('31-12-2024')).toBe(true);
    });

    it('should return true for format-valid but date-invalid strings', () => {
      // Format is correct, but date doesn't exist
      expect(isValidDateFormat('32-01-2024')).toBe(true);
      expect(isValidDateFormat('31-02-2024')).toBe(true);
    });

    it('should return false for YYYY-MM-DD format', () => {
      expect(isValidDateFormat('2024-01-15')).toBe(false);
    });

    it('should return false for single digit day', () => {
      expect(isValidDateFormat('5-01-2024')).toBe(false);
    });

    it('should return false for single digit month', () => {
      expect(isValidDateFormat('15-1-2024')).toBe(false);
    });

    it('should return false for date with slashes', () => {
      expect(isValidDateFormat('15/01/2024')).toBe(false);
    });

    it('should return false for empty string', () => {
      expect(isValidDateFormat('')).toBe(false);
    });

    it('should return false for non-date string', () => {
      expect(isValidDateFormat('not-a-date')).toBe(false);
    });
  });

  describe('formatDateDDMMYYYY', () => {
    it('should format a Date object to DD-MM-YYYY string', () => {
      const date = new Date(Date.UTC(2024, 0, 15, 0, 0, 0, 0));
      expect(formatDateDDMMYYYY(date)).toBe('15-01-2024');
    });

    it('should format with leading zeros for single digit day', () => {
      const date = new Date(Date.UTC(2024, 5, 5, 0, 0, 0, 0));
      expect(formatDateDDMMYYYY(date)).toBe('05-06-2024');
    });

    it('should format with leading zeros for single digit month', () => {
      const date = new Date(Date.UTC(2024, 0, 25, 0, 0, 0, 0));
      expect(formatDateDDMMYYYY(date)).toBe('25-01-2024');
    });

    it('should format last day of month', () => {
      const date = new Date(Date.UTC(2024, 11, 31, 0, 0, 0, 0));
      expect(formatDateDDMMYYYY(date)).toBe('31-12-2024');
    });

    it('should format February 29 in leap year', () => {
      const date = new Date(Date.UTC(2024, 1, 29, 0, 0, 0, 0));
      expect(formatDateDDMMYYYY(date)).toBe('29-02-2024');
    });
  });

  describe('round-trip conversion', () => {
    it('should parse and format back to the same string', () => {
      const original = '15-01-2024';
      const parsed = parseDateDDMMYYYY(original, 'date');
      const formatted = formatDateDDMMYYYY(parsed);
      
      expect(formatted).toBe(original);
    });

    it('should work for various dates', () => {
      const dates = [
        '01-01-2024',
        '31-12-2024',
        '29-02-2024',
        '15-06-2023',
        '28-02-2023'
      ];

      dates.forEach(dateStr => {
        const parsed = parseDateDDMMYYYY(dateStr, 'date');
        const formatted = formatDateDDMMYYYY(parsed);
        expect(formatted).toBe(dateStr);
      });
    });
  });
});
