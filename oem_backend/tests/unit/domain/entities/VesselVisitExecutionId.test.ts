/**
 * Testes Funcionais de Caixa Opaca com SUT = Classe (Value Object)
 * User Story 4.1.7: Create VVE when vessel arrives at port
 * 
 * Acceptance Criteria:
 * - An automatic VVE identifier must be assigned, whose pattern is like VVN IDs
 */

import { VesselVisitExecutionId } from '../../../../src/domain/value-objects/VesselVisitExecutionId';
import { ValidationError } from '../../../../src/shared/errors';

describe('VesselVisitExecutionId Value Object - Domain Tests (US 4.1.7)', () => {
  
  describe('Constructor - Valid IDs', () => {
    /**
     * Test: Valid VVE ID pattern (VVE + 7 digits)
     * AC: An automatic VVE identifier must be assigned, whose pattern is like VVN IDs
     */
    it('should create VVE ID with valid pattern VVE0000001', () => {
      const id = new VesselVisitExecutionId('VVE0000001');
      
      expect(id.getValue()).toBe('VVE0000001');
    });

    it('should create VVE ID with pattern VVE1234567', () => {
      const id = new VesselVisitExecutionId('VVE1234567');
      
      expect(id.getValue()).toBe('VVE1234567');
    });

    it('should create VVE ID with pattern VVE9999999', () => {
      const id = new VesselVisitExecutionId('VVE9999999');
      
      expect(id.getValue()).toBe('VVE9999999');
    });

    it('should create VVE ID with sequential pattern', () => {
      const ids = [
        new VesselVisitExecutionId('VVE0000001'),
        new VesselVisitExecutionId('VVE0000002'),
        new VesselVisitExecutionId('VVE0000003')
      ];
      
      expect(ids[0].getValue()).toBe('VVE0000001');
      expect(ids[1].getValue()).toBe('VVE0000002');
      expect(ids[2].getValue()).toBe('VVE0000003');
    });
  });

  describe('Constructor - Invalid IDs', () => {
    /**
     * Test: Empty ID should throw ValidationError
     */
    it('should throw ValidationError for empty string', () => {
      expect(() => new VesselVisitExecutionId('')).toThrow(ValidationError);
    });

    it('should throw ValidationError for whitespace only', () => {
      expect(() => new VesselVisitExecutionId('   ')).toThrow(ValidationError);
    });

    /**
     * Test: Wrong prefix should throw ValidationError
     */
    it('should throw ValidationError for wrong prefix VNF', () => {
      expect(() => new VesselVisitExecutionId('VNF0000001')).toThrow(ValidationError);
    });

    it('should throw ValidationError for wrong prefix INV', () => {
      expect(() => new VesselVisitExecutionId('INV0000001')).toThrow(ValidationError);
    });

    it('should throw ValidationError for lowercase prefix', () => {
      expect(() => new VesselVisitExecutionId('vve0000001')).toThrow(ValidationError);
    });

    /**
     * Test: Wrong number of digits should throw ValidationError
     */
    it('should throw ValidationError for 6 digits (VVE000001)', () => {
      expect(() => new VesselVisitExecutionId('VVE000001')).toThrow(ValidationError);
    });

    it('should throw ValidationError for 8 digits (VVE00000001)', () => {
      expect(() => new VesselVisitExecutionId('VVE00000001')).toThrow(ValidationError);
    });

    it('should throw ValidationError for no digits (VVE)', () => {
      expect(() => new VesselVisitExecutionId('VVE')).toThrow(ValidationError);
    });

    /**
     * Test: Non-numeric characters should throw ValidationError
     */
    it('should throw ValidationError for letters in numeric part', () => {
      expect(() => new VesselVisitExecutionId('VVE000000A')).toThrow(ValidationError);
    });

    it('should throw ValidationError for special characters', () => {
      expect(() => new VesselVisitExecutionId('VVE000-001')).toThrow(ValidationError);
    });
  });

  describe('Equality', () => {
    /**
     * Test: Two IDs with same value should be equal
     */
    it('should return true for equal IDs', () => {
      const id1 = new VesselVisitExecutionId('VVE0000001');
      const id2 = new VesselVisitExecutionId('VVE0000001');
      
      expect(id1.equals(id2)).toBe(true);
    });

    it('should return false for different IDs', () => {
      const id1 = new VesselVisitExecutionId('VVE0000001');
      const id2 = new VesselVisitExecutionId('VVE0000002');
      
      expect(id1.equals(id2)).toBe(false);
    });
  });

  describe('toString', () => {
    /**
     * Test: toString should return the ID value
     */
    it('should return ID value as string', () => {
      const id = new VesselVisitExecutionId('VVE0000001');
      
      expect(id.toString()).toBe('VVE0000001');
    });
  });

  describe('Pattern Similarity with VVN IDs', () => {
    /**
     * Test: VVE ID pattern should be similar to VVN ID pattern
     * AC: An automatic VVE identifier must be assigned, whose pattern is like VVN IDs
     */
    it('should have same length as VVN ID (10 characters)', () => {
      const vveId = new VesselVisitExecutionId('VVE0000001');
      const vnfIdLength = 'VNF0000001'.length;
      
      expect(vveId.getValue().length).toBe(vnfIdLength);
      expect(vveId.getValue().length).toBe(10);
    });

    it('should have 3-letter prefix like VVN IDs', () => {
      const vveId = new VesselVisitExecutionId('VVE0000001');
      const prefix = vveId.getValue().substring(0, 3);
      
      expect(prefix).toBe('VVE');
      expect(prefix.length).toBe(3);
    });

    it('should have 7-digit numeric suffix like VVN IDs', () => {
      const vveId = new VesselVisitExecutionId('VVE0000001');
      const suffix = vveId.getValue().substring(3);
      
      expect(suffix).toMatch(/^\d{7}$/);
    });
  });
});
