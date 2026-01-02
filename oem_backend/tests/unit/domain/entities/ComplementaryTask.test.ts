import { ComplementaryTask, TaskStatus } from '../../../../src/domain/entities/ComplementaryTask';
import { VesselVisitExecutionId } from '../../../../src/domain/value-objects/VesselVisitExecutionId';
import { ValidationError } from '../../../../src/shared/errors';

describe('ComplementaryTask Entity', () => {
    const validProps = {
        id: 'CTASK0000001',
        vesselVisitExecutionId: new VesselVisitExecutionId('VVE0000001'),
        categoryId: 'CAT01',
        description: 'Routine maintenance',
        duration: 3600,
        resourcesUsed: ['Team A'],
        status: TaskStatus.PENDING,
        observations: 'Initial observation'
    };

    describe('Creation', () => {
        it('should create a valid ComplementaryTask', () => {
            const task = new ComplementaryTask(validProps);
            expect(task).toBeTruthy();
            expect(task.getId()).toBe(validProps.id);
            expect(task.getStatus()).toBe(TaskStatus.PENDING);
        });

        it('should use default values for optional properties', () => {
            const task = new ComplementaryTask({
                id: 'CTASK0000001',
                vesselVisitExecutionId: new VesselVisitExecutionId('VVE0000001'),
                categoryId: 'CAT01',
                description: 'Routine maintenance',
                duration: 3600
            });

            expect(task.getStatus()).toBe(TaskStatus.PENDING);
            expect(task.getResourcesUsed()).toEqual([]);
            expect(task.getObservations()).toBe('');
            expect(task.getCreatedAt()).toBeInstanceOf(Date);
        });
    });

    describe('Validation', () => {
        it('should throw error if ID is empty', () => {
            expect(() => new ComplementaryTask({ ...validProps, id: '' }))
                .toThrow(ValidationError);
        });

        it('should throw error if ID format is invalid', () => {
            expect(() => new ComplementaryTask({ ...validProps, id: 'INVALID' }))
                .toThrow(ValidationError);
        });

        it('should throw error if description is empty', () => {
            expect(() => new ComplementaryTask({ ...validProps, description: '' }))
                .toThrow(ValidationError);
        });

        it('should throw error if duration is not positive', () => {
            expect(() => new ComplementaryTask({ ...validProps, duration: 0 }))
                .toThrow(ValidationError);
            expect(() => new ComplementaryTask({ ...validProps, duration: -10 }))
                .toThrow(ValidationError);
        });

        it('should throw error if description exceeds 500 chars', () => {
            const longDescription = 'a'.repeat(501);
            expect(() => new ComplementaryTask({ ...validProps, description: longDescription }))
                .toThrow(ValidationError);
        });
    });

    describe('Updates', () => {
        let task: ComplementaryTask;

        beforeEach(() => {
            task = new ComplementaryTask(validProps);
        });

        it('should update status', () => {
            task.updateStatus(TaskStatus.IN_PROGRESS);
            expect(task.getStatus()).toBe(TaskStatus.IN_PROGRESS);
            expect(task.isInProgress()).toBe(true);
        });

        it('should throw error for invalid status update', () => {
            expect(() => task.updateStatus('INVALID' as TaskStatus)).toThrow(ValidationError);
        });

        it('should update duration', () => {
            task.updateDuration(7200);
            expect(task.getDuration()).toBe(7200);
        });

        it('should add observations', () => {
            task.addObservation('New observation');
            expect(task.getObservations()).toContain('Initial observation');
            expect(task.getObservations()).toContain('New observation');
        });
    });
});
