import { ComplementaryTaskRepository } from '../../../../src/infrastructure/persistence/mongoose/repositories/ComplementaryTaskRepository';
import { TaskFilters } from '../../../../src/domain/repositories/IComplementaryTaskRepository';
import { VesselVisitExecutionId } from '../../../../src/domain/value-objects/VesselVisitExecutionId';
import { TaskStatus } from '../../../../src/domain/entities/ComplementaryTask';

describe('ComplementaryTaskRepository', () => {
    let repository: ComplementaryTaskRepository;

    beforeEach(() => {
        repository = new ComplementaryTaskRepository();
    });

    // Helper to access private buildQuery method
    const buildQuery = (filters?: TaskFilters): any => {
        return (repository as any).buildQuery(filters);
    };

    describe('buildQuery', () => {
        it('should return empty query when filters is undefined', () => {
            const query = buildQuery();
            expect(query).toEqual({});
        });

        it('should filter by vesselVisitExecutionId', () => {
            const vveId = new VesselVisitExecutionId('VVE0000001');
            const query = buildQuery({ vesselVisitExecutionId: vveId });
            expect(query.vesselVisitExecutionId).toBe('VVE0000001');
        });

        it('should filter by categoryId', () => {
            const query = buildQuery({ categoryId: 'CAT01' });
            expect(query.categoryId).toBe('CAT01');
        });

        it('should filter by status', () => {
            const query = buildQuery({ status: TaskStatus.PENDING });
            expect(query.status).toBe(TaskStatus.PENDING);
        });

        it('should filter by createdAfter date', () => {
            const date = new Date('2024-01-01');
            const query = buildQuery({ createdAfter: date });
            expect(query.createdAt.$gte).toBe(date);
        });

        it('should filter by createdBefore date', () => {
            const date = new Date('2024-01-31');
            const query = buildQuery({ createdBefore: date });
            expect(query.createdAt.$lte).toBe(date);
        });

        it('should combine multiple filters', () => {
            const vveId = new VesselVisitExecutionId('VVE0000001');
            const date = new Date('2024-01-01');
            const query = buildQuery({
                vesselVisitExecutionId: vveId,
                status: TaskStatus.COMPLETED,
                createdAfter: date
            });

            expect(query.vesselVisitExecutionId).toBe('VVE0000001');
            expect(query.status).toBe(TaskStatus.COMPLETED);
            expect(query.createdAt.$gte).toBe(date);
        });
    });
});
