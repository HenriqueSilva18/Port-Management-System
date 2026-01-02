import {
    createComplementaryTaskSchema,
    updateComplementaryTaskSchema,
    listQuerySchema
} from '../../../../src/api/validation/complementaryTaskSchemas';

describe('ComplementaryTask Schemas', () => {
    describe('createComplementaryTaskSchema', () => {
        const validPayload = {
            vesselVisitExecutionId: 'VVE0000001',
            categoryId: 'CAT01',
            description: 'Test description',
            duration: 3600,
            resourcesUsed: ['Resource 1'],
            status: 'PENDING',
            observations: 'Test observation'
        };

        it('should validate allowed payload', () => {
            const { error } = createComplementaryTaskSchema.validate(validPayload);
            expect(error).toBeUndefined();
        });

        it('should require vesselVisitExecutionId', () => {
            const { error } = createComplementaryTaskSchema.validate({ ...validPayload, vesselVisitExecutionId: undefined });
            expect(error).toBeDefined();
        });

        it('should validate VVE ID format', () => {
            const { error } = createComplementaryTaskSchema.validate({ ...validPayload, vesselVisitExecutionId: 'INVALID' });
            expect(error).toBeDefined();
        });

        it('should require duration to be positive', () => {
            const { error } = createComplementaryTaskSchema.validate({ ...validPayload, duration: -10 });
            expect(error).toBeDefined();
        });

        it('should validate status enum', () => {
            const { error } = createComplementaryTaskSchema.validate({ ...validPayload, status: 'INVALID' });
            expect(error).toBeDefined();
        });
    });

    describe('updateComplementaryTaskSchema', () => {
        it('should validate partial updates', () => {
            const { error } = updateComplementaryTaskSchema.validate({ duration: 500 });
            expect(error).toBeUndefined();
        });

        it('should require at least one field', () => {
            const { error } = updateComplementaryTaskSchema.validate({});
            expect(error).toBeDefined();
        });

        it('should valid status update', () => {
            const { error } = updateComplementaryTaskSchema.validate({ status: 'COMPLETED' });
            expect(error).toBeUndefined();
        });
    });

    describe('listQuerySchema', () => {
        it('should accept filters', () => {
            const { error } = listQuerySchema.validate({
                categoryId: 'CAT01',
                status: 'PENDING',
                page: 1,
                limit: 10
            });
            expect(error).toBeUndefined();
        });

        it('should validate pagination', () => {
            const { error } = listQuerySchema.validate({ page: -1 });
            expect(error).toBeDefined();
        });
    });
});
