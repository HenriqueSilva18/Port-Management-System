import { IncidentType } from '../../../../src/domain/entities/IncidentType';
import { IncidentTypeSeverity } from '../../../../src/domain/value-objects/IncidentTypeSeverity';
import { ValidationError } from '../../../../src/shared/errors';

describe('IncidentType Entity', () => {
    const validProps = {
        code: 'T-INC001',
        name: 'Environmental Conditions',
        description: 'Weather related incidents',
        severity: IncidentTypeSeverity.MINOR
    };

    describe('Creation', () => {
        it('should create a valid root incident type', () => {
            const type = new IncidentType(validProps);

            expect(type).toBeDefined();
            expect(type.getCode()).toBe(validProps.code);
            expect(type.getName()).toBe(validProps.name);
            expect(type.getDescription()).toBe(validProps.description);
            expect(type.getSeverity()).toBe(validProps.severity);
            expect(type.getParentId()).toBeNull();
            expect(type.isRoot()).toBe(true);
        });

        it('should create a valid child incident type', () => {
            const childProps = {
                ...validProps,
                code: 'T-INC002',
                parentId: 'T-INC001'
            };

            const type = new IncidentType(childProps);

            expect(type.getParentId()).toBe('T-INC001');
            expect(type.isRoot()).toBe(false);
        });
    });

    describe('Validation', () => {
        it('should fail creation with empty name', () => {
            expect(() => new IncidentType({ ...validProps, name: '' }))
                .toThrow(ValidationError);
            expect(() => new IncidentType({ ...validProps, name: '   ' }))
                .toThrow(ValidationError);
        });

        it('should fail creation with name exceeding 100 chars', () => {
            const longName = 'a'.repeat(101);
            expect(() => new IncidentType({ ...validProps, name: longName }))
                .toThrow(ValidationError);
        });

        it('should fail creation with description exceeding 500 chars', () => {
            const longDesc = 'a'.repeat(501);
            expect(() => new IncidentType({ ...validProps, description: longDesc }))
                .toThrow(ValidationError);
        });

        it('should fail creation with invalid severity', () => {
            expect(() => new IncidentType({ ...validProps, severity: 'INVALID' as any }))
                .toThrow(ValidationError);
        });

        it('should fail creation with self-referencing parent', () => {
            expect(() => new IncidentType({ ...validProps, parentId: validProps.code }))
                .toThrow(ValidationError);
        });

        it('should fail creation with invalid parent ID format', () => {
            expect(() => new IncidentType({ ...validProps, parentId: 'INVALID' }))
                .toThrow(Error); // Likely ValidationError or similar from ID check
        });
    });

    describe('Updates', () => {
        let type: IncidentType;

        beforeEach(() => {
            type = new IncidentType(validProps);
        });

        it('should update name', () => {
            type.updateName('New Name');
            expect(type.getName()).toBe('New Name');
        });

        it('should fail updating with invalid name', () => {
            expect(() => type.updateName('')).toThrow(ValidationError);
        });

        it('should update description', () => {
            type.updateDescription('New Desc');
            expect(type.getDescription()).toBe('New Desc');
        });

        it('should update severity', () => {
            type.updateSeverity(IncidentTypeSeverity.CRITICAL);
            expect(type.getSeverity()).toBe(IncidentTypeSeverity.CRITICAL);
        });

        it('should update parent', () => {
            type.updateParent('T-INC999');
            expect(type.getParentId()).toBe('T-INC999');
        });

        it('should fail updating parent to self', () => {
            expect(() => type.updateParent(validProps.code)).toThrow(ValidationError);
        });
    });
});
