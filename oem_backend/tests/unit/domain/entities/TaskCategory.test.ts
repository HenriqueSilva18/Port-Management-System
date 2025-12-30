/**
 * Testes Funcionais de Caixa Opaca com SUT = Classe
 * User Story 4.1.14: Manage the catalog of Complementary Task Categories
 * 
 * Acceptance Criteria:
 * - Each category must include a unique code (e.g., CTC001), a name, and a brief description
 * - Categories may optionally define a default duration or expected impact
 */

import { TaskCategory } from '../../../../src/domain/entities/TaskCategory';
import { ValidationError } from '../../../../src/shared/errors';

describe('TaskCategory Entity - Domain Tests (US 4.1.14)', () => {
  
  // Helper function to create valid TaskCategory props
  const createValidProps = (overrides: Partial<{
    id: string;
    name: string;
    description: string;
    defaultDurationMinutes?: number;
    createdAt?: Date;
  }> = {}) => ({
    id: 'TCAT0001',
    name: 'Security Check',
    description: 'Onboard security inspection before vessel departure',
    ...overrides
  });

  describe('Constructor - Happy Path', () => {
    /**
     * Test: Successful creation with valid parameters
     * AC: Each category must include a unique code, a name, and a brief description
     */
    it('should create TaskCategory with valid parameters', () => {
      const props = createValidProps();
      
      const category = new TaskCategory(props);
      
      expect(category).toBeDefined();
      expect(category.getId()).toBe('TCAT0001');
      expect(category.getName()).toBe('Security Check');
      expect(category.getDescription()).toBe('Onboard security inspection before vessel departure');
    });

    /**
     * Test: Create with optional default duration
     * AC: Categories may optionally define a default duration
     */
    it('should create TaskCategory with default duration', () => {
      const props = createValidProps({ defaultDurationMinutes: 60 });
      
      const category = new TaskCategory(props);
      
      expect(category.getDefaultDurationMinutes()).toBe(60);
    });

    /**
     * Test: Create without default duration
     */
    it('should create TaskCategory without default duration', () => {
      const props = createValidProps();
      
      const category = new TaskCategory(props);
      
      expect(category.getDefaultDurationMinutes()).toBeUndefined();
    });

    /**
     * Test: CreatedAt should be set automatically
     */
    it('should set createdAt timestamp automatically', () => {
      const beforeCreation = new Date();
      const props = createValidProps();
      
      const category = new TaskCategory(props);
      
      const afterCreation = new Date();
      expect(category.getCreatedAt().getTime()).toBeGreaterThanOrEqual(beforeCreation.getTime());
      expect(category.getCreatedAt().getTime()).toBeLessThanOrEqual(afterCreation.getTime());
    });

    /**
     * Test: Accept provided createdAt
     */
    it('should accept provided createdAt timestamp', () => {
      const customDate = new Date('2025-01-01T00:00:00Z');
      const props = createValidProps({ createdAt: customDate });
      
      const category = new TaskCategory(props);
      
      expect(category.getCreatedAt()).toEqual(customDate);
    });
  });

  describe('ID Format Validation - TCAT Pattern', () => {
    /**
     * Test: Valid TCAT format with 4 digits
     * AC: Unique code (e.g., CTC001)
     */
    it('should accept TCAT0001 format', () => {
      const props = createValidProps({ id: 'TCAT0001' });
      
      const category = new TaskCategory(props);
      
      expect(category.getId()).toBe('TCAT0001');
    });

    it('should accept TCAT1234 format', () => {
      const props = createValidProps({ id: 'TCAT1234' });
      
      const category = new TaskCategory(props);
      
      expect(category.getId()).toBe('TCAT1234');
    });

    it('should accept TCAT9999 format', () => {
      const props = createValidProps({ id: 'TCAT9999' });
      
      const category = new TaskCategory(props);
      
      expect(category.getId()).toBe('TCAT9999');
    });
  });

  describe('ID Format Validation - CTC Pattern', () => {
    /**
     * Test: Valid CTC format with 3 digits
     * AC: Unique code (e.g., CTC001)
     */
    it('should accept CTC001 format', () => {
      const props = createValidProps({ id: 'CTC001' });
      
      const category = new TaskCategory(props);
      
      expect(category.getId()).toBe('CTC001');
    });

    it('should accept CTC123 format', () => {
      const props = createValidProps({ id: 'CTC123' });
      
      const category = new TaskCategory(props);
      
      expect(category.getId()).toBe('CTC123');
    });

    it('should accept CTC999 format', () => {
      const props = createValidProps({ id: 'CTC999' });
      
      const category = new TaskCategory(props);
      
      expect(category.getId()).toBe('CTC999');
    });

    it('should accept CTC0001 format (4 digits)', () => {
      const props = createValidProps({ id: 'CTC0001' });
      
      const category = new TaskCategory(props);
      
      expect(category.getId()).toBe('CTC0001');
    });
  });

  describe('ID Validation - Invalid Formats', () => {
    /**
     * Test: Empty ID should throw ValidationError
     */
    it('should throw ValidationError for empty ID', () => {
      const props = createValidProps({ id: '' });
      
      expect(() => new TaskCategory(props)).toThrow(ValidationError);
    });

    it('should throw ValidationError for whitespace only ID', () => {
      const props = createValidProps({ id: '   ' });
      
      expect(() => new TaskCategory(props)).toThrow(ValidationError);
    });

    /**
     * Test: Invalid prefix
     */
    it('should throw ValidationError for invalid prefix', () => {
      const props = createValidProps({ id: 'ABC001' });
      
      expect(() => new TaskCategory(props)).toThrow(ValidationError);
    });

    it('should throw ValidationError for lowercase prefix', () => {
      const props = createValidProps({ id: 'tcat0001' });
      
      expect(() => new TaskCategory(props)).toThrow(ValidationError);
    });

    /**
     * Test: Invalid digit count
     */
    it('should throw ValidationError for 2 digits (CTC01)', () => {
      const props = createValidProps({ id: 'CTC01' });
      
      expect(() => new TaskCategory(props)).toThrow(ValidationError);
    });

    it('should throw ValidationError for 5 digits (TCAT00001)', () => {
      const props = createValidProps({ id: 'TCAT00001' });
      
      expect(() => new TaskCategory(props)).toThrow(ValidationError);
    });

    it('should throw ValidationError for letters in numeric part', () => {
      const props = createValidProps({ id: 'TCAT00A1' });
      
      expect(() => new TaskCategory(props)).toThrow(ValidationError);
    });
  });

  describe('Name Validation', () => {
    /**
     * Test: Name is required
     * AC: Each category must include a name
     */
    it('should throw ValidationError when name is empty', () => {
      const props = createValidProps({ name: '' });
      
      expect(() => new TaskCategory(props)).toThrow(ValidationError);
    });

    it('should throw ValidationError when name is whitespace only', () => {
      const props = createValidProps({ name: '   ' });
      
      expect(() => new TaskCategory(props)).toThrow(ValidationError);
    });

    /**
     * Test: Name length validation
     */
    it('should accept name with 100 characters', () => {
      const props = createValidProps({ name: 'a'.repeat(100) });
      
      const category = new TaskCategory(props);
      
      expect(category.getName().length).toBe(100);
    });

    it('should throw ValidationError when name exceeds 100 characters', () => {
      const props = createValidProps({ name: 'a'.repeat(101) });
      
      expect(() => new TaskCategory(props)).toThrow(ValidationError);
    });

    /**
     * Test: Valid category names from examples
     * AC: Examples - Security Check, Hull Maintenance
     */
    it('should accept "Security Check" as name', () => {
      const props = createValidProps({ name: 'Security Check' });
      
      const category = new TaskCategory(props);
      
      expect(category.getName()).toBe('Security Check');
    });

    it('should accept "Hull Maintenance" as name', () => {
      const props = createValidProps({ name: 'Hull Maintenance' });
      
      const category = new TaskCategory(props);
      
      expect(category.getName()).toBe('Hull Maintenance');
    });

    it('should accept "Onboard Security Check" as name', () => {
      const props = createValidProps({ name: 'Onboard Security Check' });
      
      const category = new TaskCategory(props);
      
      expect(category.getName()).toBe('Onboard Security Check');
    });

    it('should accept "Customs Inspection" as name', () => {
      const props = createValidProps({ name: 'Customs Inspection' });
      
      const category = new TaskCategory(props);
      
      expect(category.getName()).toBe('Customs Inspection');
    });
  });

  describe('Description Validation', () => {
    /**
     * Test: Description is optional but has max length
     * AC: Brief description of the task type or context
     */
    it('should accept empty description', () => {
      const props = createValidProps({ description: '' });
      
      const category = new TaskCategory(props);
      
      expect(category.getDescription()).toBe('');
    });

    it('should accept description with 500 characters', () => {
      const props = createValidProps({ description: 'a'.repeat(500) });
      
      const category = new TaskCategory(props);
      
      expect(category.getDescription().length).toBe(500);
    });

    it('should throw ValidationError when description exceeds 500 characters', () => {
      const props = createValidProps({ description: 'a'.repeat(501) });
      
      expect(() => new TaskCategory(props)).toThrow(ValidationError);
    });
  });

  describe('Default Duration Validation', () => {
    /**
     * Test: Default duration is optional
     * AC: Categories may optionally define a default duration
     */
    it('should accept undefined default duration', () => {
      const props = createValidProps();
      delete (props as any).defaultDurationMinutes;
      
      const category = new TaskCategory(props);
      
      expect(category.getDefaultDurationMinutes()).toBeUndefined();
    });

    /**
     * Test: Default duration must be at least 1 minute
     * AC: Expected impact (e.g., typically 1h delay)
     */
    it('should accept 1 minute as minimum duration', () => {
      const props = createValidProps({ defaultDurationMinutes: 1 });
      
      const category = new TaskCategory(props);
      
      expect(category.getDefaultDurationMinutes()).toBe(1);
    });

    it('should accept 60 minutes (1 hour) duration', () => {
      const props = createValidProps({ defaultDurationMinutes: 60 });
      
      const category = new TaskCategory(props);
      
      expect(category.getDefaultDurationMinutes()).toBe(60);
    });

    it('should accept 120 minutes (2 hours) duration', () => {
      const props = createValidProps({ defaultDurationMinutes: 120 });
      
      const category = new TaskCategory(props);
      
      expect(category.getDefaultDurationMinutes()).toBe(120);
    });

    it('should throw ValidationError for 0 minutes duration', () => {
      const props = createValidProps({ defaultDurationMinutes: 0 });
      
      expect(() => new TaskCategory(props)).toThrow(ValidationError);
    });

    it('should throw ValidationError for negative duration', () => {
      const props = createValidProps({ defaultDurationMinutes: -1 });
      
      expect(() => new TaskCategory(props)).toThrow(ValidationError);
    });
  });

  describe('Category Examples from AC', () => {
    /**
     * Test: Safety and Security categories
     * AC: Safety and Security: Onboard Security Check, Customs Inspection
     */
    it('should create Onboard Security Check category', () => {
      const props = {
        id: 'CTC001',
        name: 'Onboard Security Check',
        description: 'Security inspection performed onboard before departure',
        defaultDurationMinutes: 30
      };
      
      const category = new TaskCategory(props);
      
      expect(category.getName()).toBe('Onboard Security Check');
      expect(category.getDefaultDurationMinutes()).toBe(30);
    });

    it('should create Customs Inspection category', () => {
      const props = {
        id: 'CTC002',
        name: 'Customs Inspection',
        description: 'Official customs inspection of cargo and documentation',
        defaultDurationMinutes: 60
      };
      
      const category = new TaskCategory(props);
      
      expect(category.getName()).toBe('Customs Inspection');
      expect(category.getDefaultDurationMinutes()).toBe(60);
    });

    /**
     * Test: Maintenance categories
     * AC: Maintenance: Hull Repair, Equipment Calibration
     */
    it('should create Hull Repair category', () => {
      const props = {
        id: 'CTC003',
        name: 'Hull Repair',
        description: 'Repair work on vessel hull',
        defaultDurationMinutes: 240
      };
      
      const category = new TaskCategory(props);
      
      expect(category.getName()).toBe('Hull Repair');
      expect(category.getDefaultDurationMinutes()).toBe(240);
    });

    it('should create Equipment Calibration category', () => {
      const props = {
        id: 'CTC004',
        name: 'Equipment Calibration',
        description: 'Calibration of navigation and safety equipment',
        defaultDurationMinutes: 90
      };
      
      const category = new TaskCategory(props);
      
      expect(category.getName()).toBe('Equipment Calibration');
    });

    /**
     * Test: Cleaning and Housekeeping categories
     * AC: Cleaning and Housekeeping: Deck Cleaning, Waste Removal
     */
    it('should create Deck Cleaning category', () => {
      const props = {
        id: 'CTC005',
        name: 'Deck Cleaning',
        description: 'Cleaning of vessel deck areas',
        defaultDurationMinutes: 45
      };
      
      const category = new TaskCategory(props);
      
      expect(category.getName()).toBe('Deck Cleaning');
    });

    it('should create Waste Removal category', () => {
      const props = {
        id: 'CTC006',
        name: 'Waste Removal',
        description: 'Removal of waste materials from vessel',
        defaultDurationMinutes: 30
      };
      
      const category = new TaskCategory(props);
      
      expect(category.getName()).toBe('Waste Removal');
    });
  });

  describe('Getters - Immutability', () => {
    /**
     * Test: Getters should return copies to ensure immutability
     */
    it('should return copy of createdAt', () => {
      const props = createValidProps();
      const category = new TaskCategory(props);
      
      const date1 = category.getCreatedAt();
      const date2 = category.getCreatedAt();
      
      expect(date1).not.toBe(date2);
      expect(date1.getTime()).toBe(date2.getTime());
    });
  });
});
