/**
 * Testes Funcionais de Caixa Opaca com SUT = Classe (Value Object)
 * User Story 4.1.13: Record and manage incidents that affect port operations
 * 
 * Acceptance Criteria:
 * - Each incident record must include a unique generated ID
 */

import { IncidentId } from '../../../../src/domain/value-objects/IncidentId';
import { ValidationError } from '../../../../src/shared/errors';

describe('IncidentId Value Object - Domain Tests (US 4.1.13)', () => {
  
  describe('Constructor - Valid IDs', () => {
    /**
     * Test: Valid Incident ID pattern (INC + 7 digits)
     * AC: A unique generated ID
     */
    it('should create Incident ID with valid pattern INC0000001', () => {
      const id = new IncidentId('INC0000001');
      
      expect(id.getValue()).toBe('INC0000001');
    });

    it('should create Incident ID with pattern INC1234567', () => {
      const id = new IncidentId('INC1234567');
      
      expect(id.getValue()).toBe('INC1234567');
    });

    it('should create Incident ID with pattern INC9999999', () => {
      const id = new IncidentId('INC9999999');
      
      expect(id.getValue()).toBe('INC9999999');
    });

    it('should create Incident ID with sequential pattern', () => {
      const ids = [
        new IncidentId('INC0000001'),
        new IncidentId('INC0000002'),
        new IncidentId('INC0000003')
      ];
      
      expect(ids[0].getValue()).toBe('INC0000001');
      expect(ids[1].getValue()).toBe('INC0000002');
      expect(ids[2].getValue()).toBe('INC0000003');
    });
  });

  describe('Constructor - Invalid IDs', () => {
    /**
     * Test: Empty ID should throw ValidationError
     */
    it('should throw ValidationError for empty string', () => {
      expect(() => new IncidentId('')).toThrow(ValidationError);
    });

    it('should throw ValidationError for whitespace only', () => {
      expect(() => new IncidentId('   ')).toThrow(ValidationError);
    });

    /**
     * Test: Wrong prefix should throw ValidationError
     */
    it('should throw ValidationError for wrong prefix VVE', () => {
      expect(() => new IncidentId('VVE0000001')).toThrow(ValidationError);
    });

    it('should throw ValidationError for wrong prefix VNF', () => {
      expect(() => new IncidentId('VNF0000001')).toThrow(ValidationError);
    });

    it('should throw ValidationError for lowercase prefix', () => {
      expect(() => new IncidentId('inc0000001')).toThrow(ValidationError);
    });

    /**
     * Test: Wrong number of digits should throw ValidationError
     */
    it('should throw ValidationError for 6 digits (INC000001)', () => {
      expect(() => new IncidentId('INC000001')).toThrow(ValidationError);
    });

    it('should throw ValidationError for 8 digits (INC00000001)', () => {
      expect(() => new IncidentId('INC00000001')).toThrow(ValidationError);
    });

    it('should throw ValidationError for no digits (INC)', () => {
      expect(() => new IncidentId('INC')).toThrow(ValidationError);
    });

    /**
     * Test: Non-numeric characters should throw ValidationError
     */
    it('should throw ValidationError for letters in numeric part', () => {
      expect(() => new IncidentId('INC000000A')).toThrow(ValidationError);
    });

    it('should throw ValidationError for special characters', () => {
      expect(() => new IncidentId('INC000-001')).toThrow(ValidationError);
    });
  });

  describe('Equality', () => {
    /**
     * Test: Two IDs with same value should be equal
     */
    it('should return true for equal IDs', () => {
      const id1 = new IncidentId('INC0000001');
      const id2 = new IncidentId('INC0000001');
      
      expect(id1.equals(id2)).toBe(true);
    });

    it('should return false for different IDs', () => {
      const id1 = new IncidentId('INC0000001');
      const id2 = new IncidentId('INC0000002');
      
      expect(id1.equals(id2)).toBe(false);
    });
  });

  describe('toString', () => {
    /**
     * Test: toString should return the ID value
     */
    it('should return ID value as string', () => {
      const id = new IncidentId('INC0000001');
      
      expect(id.toString()).toBe('INC0000001');
    });
  });

  describe('ID Pattern Consistency', () => {
    /**
     * Test: Incident ID pattern should be consistent with other IDs in the system
     */
    it('should have same length as VVE ID (10 characters)', () => {
      const incidentId = new IncidentId('INC0000001');
      const vveIdLength = 'VVE0000001'.length;
      
      expect(incidentId.getValue().length).toBe(vveIdLength);
      expect(incidentId.getValue().length).toBe(10);
    });

    it('should have 3-letter prefix', () => {
      const incidentId = new IncidentId('INC0000001');
      const prefix = incidentId.getValue().substring(0, 3);
      
      expect(prefix).toBe('INC');
      expect(prefix.length).toBe(3);
    });

    it('should have 7-digit numeric suffix', () => {
      const incidentId = new IncidentId('INC0000001');
      const suffix = incidentId.getValue().substring(3);
      
      expect(suffix).toMatch(/^\d{7}$/);
    });
  });
});
