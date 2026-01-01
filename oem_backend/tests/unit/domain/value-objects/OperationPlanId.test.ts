
import { OperationPlanId } from '../../../../src/domain/value-objects/OperationPlanId';
import { ValidationError } from '../../../../src/shared/errors';

describe('OperationPlanId', () => {
    it('should create a valid OperationPlanId', () => {
        const idStr = 'OPL0000001';
        const id = new OperationPlanId(idStr);
        expect(id).toBeDefined();
        expect(id.getValue()).toBe(idStr);
        expect(id.toString()).toBe(idStr);
    });

    it('should throw ValidationError if id is empty', () => {
        expect(() => new OperationPlanId('')).toThrow(ValidationError);
        expect(() => new OperationPlanId('   ')).toThrow(ValidationError);
    });

    it('should throw ValidationError if id format is invalid (no prefix)', () => {
        expect(() => new OperationPlanId('0000001')).toThrow(ValidationError);
    });

    it('should throw ValidationError if id format is invalid (wrong prefix)', () => {
        expect(() => new OperationPlanId('ABC0000001')).toThrow(ValidationError);
    });

    it('should throw ValidationError if id format is invalid (wrong length)', () => {
        expect(() => new OperationPlanId('OPL001')).toThrow(ValidationError);
    });

    it('should throw ValidationError if id format is invalid (non-numeric suffix)', () => {
        expect(() => new OperationPlanId('OPL000000A')).toThrow(ValidationError);
    });

    it('should compare two OperationPlanIds correctly', () => {
        const id1 = new OperationPlanId('OPL0000001');
        const id2 = new OperationPlanId('OPL0000001');
        const id3 = new OperationPlanId('OPL0000002');

        expect(id1.equals(id2)).toBe(true);
        expect(id1.equals(id3)).toBe(false);
    });
});
