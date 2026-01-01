
import { OperationPlan, OperationType, OperationStatus, Operation } from '../../../../src/domain/entities/OperationPlan';
import { OperationPlanId } from '../../../../src/domain/value-objects/OperationPlanId';
import { ValidationError, BusinessRuleError } from '../../../../src/shared/errors';

describe('OperationPlan', () => {
    const validId = new OperationPlanId('OPL0000001');
    const validMetadata = {
        creationDate: new Date(),
        author: 'Test Author',
        authorId: 'USR001',
        authorEmail: 'test@example.com',
        algorithmUsed: 'simple'
    };

    const createValidOperation = (seq: number): Operation => ({
        type: OperationType.LOADING,
        containerIso: 'CONT001',
        sequenceNumber: seq,
        startTime: new Date('2024-01-01T10:00:00Z'),
        endTime: new Date('2024-01-01T11:00:00Z'),
        status: OperationStatus.TO_START_NO_DELAY
    });

    const defaultProps = {
        id: validId,
        notificationId: 'VVN001',
        operations: [createValidOperation(1)],
        metadata: validMetadata
    };

    describe('Constructor & Validation', () => {
        it('should create a valid OperationPlan', () => {
            const plan = new OperationPlan(defaultProps);
            expect(plan).toBeDefined();
            expect(plan.getId()).toBe(validId);
            expect(plan.getNotificationId()).toBe('VVN001');
        });

        it('should throw ValidationError when notificationId is empty', () => {
            expect(() => new OperationPlan({ ...defaultProps, notificationId: '' })).toThrow(ValidationError);
        });

        it('should throw ValidationError when operations array is empty', () => {
            expect(() => new OperationPlan({ ...defaultProps, operations: [] })).toThrow(ValidationError);
        });

        it('should throw ValidationError when metadata is missing', () => {
            expect(() => new OperationPlan({ ...defaultProps, metadata: undefined as any })).toThrow(ValidationError);
        });

        it('should throw ValidationError when metadata.author is empty', () => {
            expect(() => new OperationPlan({
                ...defaultProps,
                metadata: { ...validMetadata, author: '' }
            })).toThrow(ValidationError);
        });

        it('should throw ValidationError when metadata.algorithmUsed is empty', () => {
            expect(() => new OperationPlan({
                ...defaultProps,
                metadata: { ...validMetadata, algorithmUsed: '' }
            })).toThrow(ValidationError);
        });

        it('should throw ValidationError when operation type is invalid', () => {
            const invalidOp = { ...createValidOperation(1), type: 'INVALID' as any };
            expect(() => new OperationPlan({ ...defaultProps, operations: [invalidOp] })).toThrow(ValidationError);
        });

        it('should throw ValidationError when containerIso is empty', () => {
            const invalidOp = { ...createValidOperation(1), containerIso: '' };
            expect(() => new OperationPlan({ ...defaultProps, operations: [invalidOp] })).toThrow(ValidationError);
        });

        it('should throw ValidationError when sequenceNumber is not positive integer', () => {
            const invalidOp1 = { ...createValidOperation(1), sequenceNumber: 0 };
            const invalidOp2 = { ...createValidOperation(1), sequenceNumber: 1.5 };
            expect(() => new OperationPlan({ ...defaultProps, operations: [invalidOp1] })).toThrow(ValidationError);
            expect(() => new OperationPlan({ ...defaultProps, operations: [invalidOp2] })).toThrow(ValidationError);
        });

        it('should throw BusinessRuleError when startTime >= endTime', () => {
            const invalidOp = {
                ...createValidOperation(1),
                startTime: new Date('2024-01-01T12:00:00Z'),
                endTime: new Date('2024-01-01T11:00:00Z')
            };
            expect(() => new OperationPlan({ ...defaultProps, operations: [invalidOp] })).toThrow(BusinessRuleError);
        });

        it('should throw BusinessRuleError when sequence numbers are duplicated', () => {
            const op1 = createValidOperation(1);
            const op2 = createValidOperation(1); // Duplicate sequence
            expect(() => new OperationPlan({ ...defaultProps, operations: [op1, op2] })).toThrow(BusinessRuleError);
        });
    });

    describe('Operations CRUD', () => {
        let plan: OperationPlan;

        beforeEach(() => {
            plan = new OperationPlan({
                ...defaultProps,
                operations: [createValidOperation(1)]
            });
        });

        it('should add operation successfully', () => {
            const newOp = createValidOperation(2);
            plan.addOperation(newOp);
            expect(plan.getOperationCount()).toBe(2);
            expect(plan.getOperationBySequence(2)).toEqual(newOp);
        });

        it('should throw BusinessRuleError when adding duplicate sequence', () => {
            const duplicateOp = createValidOperation(1);
            expect(() => plan.addOperation(duplicateOp)).toThrow(BusinessRuleError);
        });

        it('should update operation by sequence number', () => {
            const updateProps = { status: OperationStatus.COMPLETE };
            // Note: Use string 'COMPLETE' or 'COMPLETED' based on enum. Enum in file has COMPLETE.
            // Let's check the imported enum usage.
            plan.updateOperation(1, { status: OperationStatus.COMPLETE });
            const updated = plan.getOperationBySequence(1);
            expect(updated?.status).toBe(OperationStatus.COMPLETE);
        });

        it('should throw BusinessRuleError when updating non-existent operation', () => {
            expect(() => plan.updateOperation(99, { status: OperationStatus.COMPLETE })).toThrow(BusinessRuleError);
        });

        it('should remove operation by sequence number', () => {
            plan.addOperation(createValidOperation(2));
            plan.removeOperation(1);
            expect(plan.getOperationCount()).toBe(1);
            expect(plan.getOperationBySequence(1)).toBeUndefined();
            expect(plan.getOperationBySequence(2)).toBeDefined();
        });

        it('should throw BusinessRuleError when removing non-existent operation', () => {
            expect(() => plan.removeOperation(99)).toThrow(BusinessRuleError);
        });

        it('should throw BusinessRuleError when removing last operation', () => {
            // Plan starts with 1 operation
            expect(() => plan.removeOperation(1)).toThrow(BusinessRuleError);
        });
    });

    describe('Status & Queries', () => {
        let plan: OperationPlan;

        beforeEach(() => {
            const op1 = { ...createValidOperation(1), status: OperationStatus.COMPLETE };
            const op2 = { ...createValidOperation(2), status: OperationStatus.STARTED };
            const op3 = { ...createValidOperation(3), status: OperationStatus.TO_START_NO_DELAY };

            plan = new OperationPlan({
                ...defaultProps,
                operations: [op1, op2, op3]
            });
        });

        it('should get operations sorted by sequence', () => {
            // Create plan with unsorted operations
            const unsortedPlan = new OperationPlan({
                ...defaultProps,
                operations: [createValidOperation(2), createValidOperation(1)]
            });
            const detailed = unsortedPlan.getOperationsSorted();
            expect(detailed[0].sequenceNumber).toBe(1);
            expect(detailed[1].sequenceNumber).toBe(2);
        });

        it('should get operations by type', () => {
            const loading = plan.getOperationsByType(OperationType.LOADING);
            expect(loading.length).toBe(3); // All are LOADING in helper
        });

        it('should get operations by status', () => {
            const completed = plan.getOperationsByStatus(OperationStatus.COMPLETE);
            expect(completed.length).toBe(1);
            expect(completed[0].sequenceNumber).toBe(1);
        });

        it('should check if plan is complete', () => {
            expect(plan.isComplete()).toBe(false);

            // Update all to complete
            plan.updateOperationStatus(2, OperationStatus.COMPLETE);
            plan.updateOperationStatus(3, OperationStatus.COMPLETE);
            expect(plan.isComplete()).toBe(true);
        });

        it('should get next operation to start', () => {
            // op2 is STARTED, op3 is TO_START
            // Logic is: find FIRST non-complete by sequence
            // op1 is COMPLETE.
            // op2 is STARTED (so it is next "active" thing effectively, or maybe logic implies "not complete")
            // Let's check method behavior in Outline: "find(op => op.status !== OperationStatus.COMPLETE)"

            const next = plan.getNextOperation();
            expect(next?.sequenceNumber).toBe(2); // Sequence 2 is STARTED, so it's not complete.
        });
    });
});
