
import { OperationPlanMapper } from '../../../../src/application/mappers/OperationPlanMapper';
import { OperationPlan, OperationType, OperationStatus } from '../../../../src/domain/entities/OperationPlan';
import { OperationPlanId } from '../../../../src/domain/value-objects/OperationPlanId';
import { CreateOperationPlanDTO, OperationDTO } from '../../../../src/application/dtos/OperationPlanDTO';

describe('OperationPlanMapper', () => {
    describe('toDomain', () => {
        it('should convert CreateOperationPlanDTO to OperationPlan entity', () => {
            const dto: CreateOperationPlanDTO = {
                notificationId: 'VVN001',
                vesselInfo: {
                    imo: 'IMO1234567',
                    name: 'Test Vessel',
                    assignedDock: 'dock1'
                },
                operations: [
                    {
                        type: 'LOADING',
                        containerIso: 'CONT001',
                        sequenceNumber: 1,
                        startTime: '2024-01-01T10:00:00Z',
                        endTime: '2024-01-01T11:00:00Z',
                        status: 'TO_START_NO_DELAY',
                        assignedCrane: 'CRANE-01',
                        assignedStaff: ['STAFF-01']
                    }
                ],
                metadata: {
                    author: 'Test Author',
                    authorId: 'USR001',
                    authorEmail: 'test@example.com',
                    algorithmUsed: 'simple'
                }
            };

            const id = new OperationPlanId('OPL0000001');
            const entity = OperationPlanMapper.toDomain(dto, id);

            expect(entity).toBeInstanceOf(OperationPlan);
            expect(entity.getId().equals(id)).toBe(true);
            expect(entity.getNotificationId()).toBe(dto.notificationId);
            expect(entity.getOperations()).toHaveLength(1);

            const op = entity.getOperationBySequence(1);
            expect(op).toBeDefined();
            expect(op?.containerIso).toBe('CONT001');
            expect(op?.assignedCrane).toBe('CRANE-01');
        });
    });

    describe('toDTO', () => {
        it('should convert OperationPlan entity to OperationPlanDTO', () => {
            const entity = new OperationPlan({
                id: new OperationPlanId('OPL0000001'),
                notificationId: 'VVN001',
                operations: [
                    {
                        type: OperationType.LOADING,
                        containerIso: 'CONT001',
                        sequenceNumber: 1,
                        startTime: new Date('2024-01-01T10:00:00Z'),
                        endTime: new Date('2024-01-01T11:00:00Z'),
                        status: OperationStatus.TO_START_NO_DELAY,
                        assignedCrane: 'CRANE-01'
                    }
                ],
                metadata: {
                    creationDate: new Date('2024-01-01T09:00:00Z'),
                    author: 'Test Author',
                    authorId: 'USR001',
                    authorEmail: 'test@example.com',
                    algorithmUsed: 'simple'
                }
            });

            const dto = OperationPlanMapper.toDTO(entity);

            expect(dto.id).toBe('OPL0000001');
            expect(dto.operations).toHaveLength(1);
            expect(dto.operations[0].sequenceNumber).toBe(1);
            expect(dto.operations[0].startTime).toBe('2024-01-01T10:00:00.000Z');
            expect(dto.metadata.algorithmUsed).toBe('simple');
        });

        it('should handle missing optional vessel info', () => {
            const entity = new OperationPlan({
                id: new OperationPlanId('OPL0000001'),
                notificationId: 'VVN001',
                operations: [
                    {
                        type: OperationType.LOADING,
                        containerIso: 'CONT001',
                        sequenceNumber: 1,
                        startTime: new Date(),
                        endTime: new Date(Date.now() + 3600000),
                        status: OperationStatus.TO_START_NO_DELAY
                    }
                ],
                metadata: {
                    creationDate: new Date(),
                    author: 'Author',
                    authorId: 'ID',
                    authorEmail: 'email',
                    algorithmUsed: 'simple'
                },
                vesselInfo: undefined
            });

            const dto = OperationPlanMapper.toDTO(entity);
            expect(dto.vesselInfo).toBeUndefined();
        });
    });

    describe('toDTOArray', () => {
        it('should convert array of entities', () => {
            const entity = new OperationPlan({
                id: new OperationPlanId('OPL0000001'),
                notificationId: 'VVN001',
                operations: [{
                    type: OperationType.LOADING,
                    containerIso: 'C1',
                    sequenceNumber: 1,
                    startTime: new Date(),
                    endTime: new Date(Date.now() + 3600000),
                    status: OperationStatus.TO_START_NO_DELAY
                }],
                metadata: {
                    creationDate: new Date(),
                    author: 'A',
                    authorId: '1',
                    authorEmail: 'e',
                    algorithmUsed: 's'
                }
            });

            const dtos = OperationPlanMapper.toDTOArray([entity, entity]);
            expect(dtos).toHaveLength(2);
        });
    });
});
