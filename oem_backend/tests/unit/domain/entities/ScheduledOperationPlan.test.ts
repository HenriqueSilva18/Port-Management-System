
import { ScheduledOperationPlan, ScheduledPlanMetadata, VvnSummary } from '../../../../src/domain/entities/ScheduledOperationPlan';
import { ValidationError } from '../../../../src/shared/errors';

describe('ScheduledOperationPlan', () => {
    const validMetadata: ScheduledPlanMetadata = {
        creationDate: new Date(),
        author: 'Test Author',
        authorId: 'USR001',
        authorEmail: 'test@example.com',
        algorithmUsed: 'simple'
    };

    const validVvnSummary: VvnSummary = {
        vvnId: 'VVN001',
        vesselId: 'VESSEL001',
        vesselName: 'Test Vessel',
        estimatedArrival: new Date('2024-01-01T10:00:00Z'),
        estimatedDeparture: new Date('2024-01-01T14:00:00Z'),
        berthId: 'BERTH-01'
    };

    const defaultProps = {
        id: 'SCH-001',
        targetDate: new Date('2024-01-01'),
        vvnSummaries: [validVvnSummary],
        resourceAssignments: [],
        plannedOperations: [],
        metadata: validMetadata
    };

    describe('Constructor & Validation', () => {
        it('should create a valid ScheduledOperationPlan', () => {
            const plan = new ScheduledOperationPlan(defaultProps);
            expect(plan).toBeDefined();
            expect(plan.getId()).toBe('SCH-001');
            expect(plan.getVvnCount()).toBe(1);
        });

        it('should throw ValidationError when id is empty', () => {
            expect(() => new ScheduledOperationPlan({ ...defaultProps, id: '' })).toThrow(ValidationError);
        });

        it('should throw ValidationError when targetDate is invalid', () => {
            expect(() => new ScheduledOperationPlan({ ...defaultProps, targetDate: new Date('invalid') })).toThrow(ValidationError);
        });

        it('should throw ValidationError when metadata is missing', () => {
            expect(() => new ScheduledOperationPlan({ ...defaultProps, metadata: undefined as any })).toThrow(ValidationError);
        });

        it('should throw ValidationError when metadata.author is empty', () => {
            expect(() => new ScheduledOperationPlan({
                ...defaultProps,
                metadata: { ...validMetadata, author: '' }
            })).toThrow(ValidationError);
        });

        it('should throw ValidationError when algorithmUsed is invalid', () => {
            expect(() => new ScheduledOperationPlan({
                ...defaultProps,
                metadata: { ...validMetadata, algorithmUsed: 'invalid' as any }
            })).toThrow(ValidationError);
        });
    });

    describe('Getters & Summaries', () => {
        it('should return immutable date', () => {
            const plan = new ScheduledOperationPlan(defaultProps);
            const date = plan.getTargetDate();
            date.setFullYear(2025);
            expect(plan.getTargetDate().getFullYear()).toBe(2024);
        });

        it('should return immutable lists', () => {
            const plan = new ScheduledOperationPlan(defaultProps);
            const vvns = plan.getVvnSummaries();
            vvns.pop(); // Modify local copy
            expect(plan.getVvnSummaries().length).toBe(1); // Original should remain
        });

        it('should calculate totals correctly', () => {
            const plan = new ScheduledOperationPlan({
                ...defaultProps,
                plannedOperations: [
                    {
                        operationId: 'OP1',
                        cargoType: 'CONTAINER',
                        quantity: 100,
                        estimatedDuration: 3600, // 60 min
                        assignedResources: [],
                        scheduledStart: new Date(),
                        scheduledEnd: new Date()
                    },
                    {
                        operationId: 'OP2',
                        cargoType: 'CONTAINER',
                        quantity: 200,
                        estimatedDuration: 1800, // 30 min
                        assignedResources: [],
                        scheduledStart: new Date(),
                        scheduledEnd: new Date()
                    }
                ],
                resourceAssignments: [
                    // Mock ResourceAssignments (just casting since entity expects array of objects that look right or class instances)
                    // Code expects ResourceAssignment instances usually, let's verify if we need to mock them or if plain objects work.
                    // The constructor takes ResourceAssignment[]. 
                    // Let's assume we pass empty array as we tested logic in ResourceAssignment test.
                ] as any[]
            });

            expect(plan.getTotalPlannedOperations()).toBe(2);
            expect(plan.getTotalEstimatedDuration()).toBe(5400); // 3600 + 1800
        });
    });

    describe('Serialization', () => {
        it('should convert to plain object correctly', () => {
            const plan = new ScheduledOperationPlan(defaultProps);
            const plain = plan.toPlainObject();

            expect(plain.id).toBe(defaultProps.id);
            expect(plain.targetDate).toBe(defaultProps.targetDate.toISOString());
            expect(plain.vvnSummaries[0].vvnId).toBe(validVvnSummary.vvnId);
            expect(plain.metadata.author).toBe(validMetadata.author);
        });
    });
});
