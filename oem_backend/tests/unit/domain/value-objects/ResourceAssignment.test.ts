
import { ResourceAssignment } from '../../../../src/domain/value-objects/ResourceAssignment';
import { ValidationError } from '../../../../src/shared/errors';

describe('ResourceAssignment', () => {
    const validProps = {
        resourceId: 'CRANE-01',
        resourceType: 'CRANE' as const,
        resourceName: 'Crane 01',
        assignedFrom: new Date('2024-01-01T10:00:00Z'),
        assignedTo: new Date('2024-01-01T12:00:00Z'),
        quantity: 1,
        operationId: 'OP-001'
    };

    it('should create a valid ResourceAssignment', () => {
        const assignment = new ResourceAssignment(validProps);
        expect(assignment.getResourceId()).toBe(validProps.resourceId);
        expect(assignment.getResourceType()).toBe(validProps.resourceType);
        expect(assignment.getResourceName()).toBe(validProps.resourceName);
        // Should be deep copied or at least same time
        expect(assignment.getAssignedFrom().getTime()).toBe(validProps.assignedFrom.getTime());
        expect(assignment.getAssignedTo().getTime()).toBe(validProps.assignedTo.getTime());
        expect(assignment.getQuantity()).toBe(validProps.quantity);
        expect(assignment.getOperationId()).toBe(validProps.operationId);
    });

    it('should throw ValidationError if resourceId is empty', () => {
        expect(() => new ResourceAssignment({ ...validProps, resourceId: '' })).toThrow(ValidationError);
    });

    it('should throw ValidationError if resourceName is empty', () => {
        expect(() => new ResourceAssignment({ ...validProps, resourceName: '' })).toThrow(ValidationError);
    });

    it('should throw ValidationError if operationId is empty', () => {
        expect(() => new ResourceAssignment({ ...validProps, operationId: '' })).toThrow(ValidationError);
    });

    it('should throw ValidationError if assignedFrom is invalid', () => {
        expect(() => new ResourceAssignment({ ...validProps, assignedFrom: new Date('invalid') })).toThrow(ValidationError);
    });

    it('should throw ValidationError if assignedTo is invalid', () => {
        expect(() => new ResourceAssignment({ ...validProps, assignedTo: new Date('invalid') })).toThrow(ValidationError);
    });

    it('should throw ValidationError if assignedFrom >= assignedTo', () => {
        const invalidDates = {
            assignedFrom: new Date('2024-01-01T12:00:00Z'),
            assignedTo: new Date('2024-01-01T10:00:00Z')
        };
        expect(() => new ResourceAssignment({ ...validProps, ...invalidDates })).toThrow(ValidationError);

        // Test equal dates
        const equalDates = {
            assignedFrom: new Date('2024-01-01T12:00:00Z'),
            assignedTo: new Date('2024-01-01T12:00:00Z')
        };
        expect(() => new ResourceAssignment({ ...validProps, ...equalDates })).toThrow(ValidationError);
    });

    it('should throw ValidationError if quantity is <= 0', () => {
        expect(() => new ResourceAssignment({ ...validProps, quantity: 0 })).toThrow(ValidationError);
        expect(() => new ResourceAssignment({ ...validProps, quantity: -1 })).toThrow(ValidationError);
    });

    it('should throw ValidationError if resourceType is invalid', () => {
        expect(() => new ResourceAssignment({ ...validProps, resourceType: 'INVALID' as any })).toThrow(ValidationError);
    });

    it('should calculate duration correctly', () => {
        const assignment = new ResourceAssignment(validProps);
        // 2 hours = 7200 seconds
        expect(assignment.getDuration()).toBe(7200);
    });

    it('should detect overlaps correctly', () => {
        const assignment = new ResourceAssignment(validProps);
        // Assignment is 10:00 - 12:00

        // Overlap exact match
        expect(assignment.overlapsWithTimeRange(
            new Date('2024-01-01T10:00:00Z'),
            new Date('2024-01-01T12:00:00Z')
        )).toBe(true);

        // Overlap inside
        expect(assignment.overlapsWithTimeRange(
            new Date('2024-01-01T10:30:00Z'),
            new Date('2024-01-01T11:30:00Z')
        )).toBe(true);

        // Overlap partial start
        expect(assignment.overlapsWithTimeRange(
            new Date('2024-01-01T09:00:00Z'),
            new Date('2024-01-01T11:00:00Z')
        )).toBe(true);

        // Overlap partial end
        expect(assignment.overlapsWithTimeRange(
            new Date('2024-01-01T11:00:00Z'),
            new Date('2024-01-01T13:00:00Z')
        )).toBe(true);

        // No overlap before
        expect(assignment.overlapsWithTimeRange(
            new Date('2024-01-01T08:00:00Z'),
            new Date('2024-01-01T10:00:00Z')
        )).toBe(false);

        // No overlap after
        expect(assignment.overlapsWithTimeRange(
            new Date('2024-01-01T12:00:00Z'),
            new Date('2024-01-01T14:00:00Z')
        )).toBe(false);
    });

    it('should serialize to plain object', () => {
        const assignment = new ResourceAssignment(validProps);
        const plain = assignment.toPlainObject();

        expect(plain).toEqual({
            resourceId: validProps.resourceId,
            resourceType: validProps.resourceType,
            resourceName: validProps.resourceName,
            assignedFrom: validProps.assignedFrom.toISOString(),
            assignedTo: validProps.assignedTo.toISOString(),
            quantity: validProps.quantity,
            operationId: validProps.operationId
        });
    });
});
