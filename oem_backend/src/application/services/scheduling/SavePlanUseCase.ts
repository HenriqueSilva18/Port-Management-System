/**
 * Save Plan Use Case
 * 
 * Application layer service for saving confirmed operation plans.
 * Sends the approved plan to the OEM Backend via REST API
 * and records audit metadata.
 */

import { Logger } from '../../../shared/logger/logger';
import { ValidationError, BusinessRuleError } from '../../../shared/errors';
import { IOemApiClient, SavePlanResult } from '../../../domain/services/IOemApiClient';
import { IOperationPlanRepository } from '../../../domain/repositories/IOperationPlanRepository';
import { OperationPlan, Operation, OperationType, OperationStatus } from '../../../domain/entities/OperationPlan';
import { OperationPlanId } from '../../../domain/value-objects/OperationPlanId';
import { ScheduledOperationPlan, AlgorithmType, VvnSummary, ScheduledPlanMetadata, PlannedOperation } from '../../../domain/entities/ScheduledOperationPlan';
import { ResourceAssignment } from '../../../domain/value-objects/ResourceAssignment';
import {
    SavePlanRequestDTO,
    SavePlanResponseDTO,
    GeneratePlanResponseDTO
} from '../../dtos/SchedulingDTO';

/**
 * Save Plan Use Case
 */
export class SavePlanUseCase {
    constructor(
        private readonly planRepository: IOperationPlanRepository,
        private readonly logger: Logger
    ) { }

    /**
     * Execute the use case to save an operation plan
     */
    async execute(request: SavePlanRequestDTO): Promise<SavePlanResponseDTO> {
        this.logger.info('Saving operation plan', {
            planId: request.plan?.id
        });

        try {
            // 1. Validate input
            this.validateRequest(request);

            // 2. Convert DTO to domain entity (ScheduledOperationPlan - Preview)
            const scheduledPlan = this.toDomainEntity(request.plan);

            // 3. Convert to Persistence Entity (OperationPlan)
            const persistencePlan = this.toPersistenceEntity(scheduledPlan);

            console.log('[DEBUG] Saving Plan:', JSON.stringify(persistencePlan, null, 2));

            // 4. Save to Repository
            const savedPlan = await this.planRepository.save(persistencePlan);

            const saveResult: SavePlanResult = {
                success: true,
                savedPlanId: savedPlan.getId().getValue(),
                message: 'Operation plan saved successfully',
                savedAt: new Date()
            };

            // 5. Record audit metadata
            this.recordAudit(scheduledPlan, saveResult);

            // 6. Convert to response DTO
            const response = this.toResponseDTO(saveResult);

            this.logger.info('Operation plan saved successfully', {
                planId: request.plan.id,
                savedPlanId: response.savedPlanId
            });

            return response;

        } catch (error) {
            this.logger.error('Error saving operation plan', error as Error, {
                planId: request.plan?.id
            });
            throw error;
        }
    }

    /**
     * Validate the request DTO
     */
    private validateRequest(request: SavePlanRequestDTO): void {
        if (!request.plan) {
            throw new ValidationError('plan', 'Plan is required');
        }

        const plan = request.plan;

        if (!plan.id || plan.id.trim().length === 0) {
            throw new ValidationError('plan.id', 'Plan ID is required');
        }

        if (!plan.targetDate || plan.targetDate.trim().length === 0) {
            throw new ValidationError('plan.targetDate', 'Target date is required');
        }

        if (!plan.metadata) {
            throw new ValidationError('plan.metadata', 'Plan metadata is required');
        }

        if (!plan.metadata.authorId || plan.metadata.authorId.trim().length === 0) {
            throw new ValidationError('plan.metadata.authorId', 'Author ID is required');
        }

        // Email is optional for save (can come from legacy plans)
        if (!plan.metadata.authorEmail) {
            this.logger.debug('Plan missing authorEmail');
        }

        if (!plan.plannedOperations || plan.plannedOperations.length === 0) {
            throw new ValidationError('plan.plannedOperations', 'At least one planned operation is required');
        }
    }

    /**
     * Convert response DTO to domain entity (ScheduledOperationPlan)
     */
    private toDomainEntity(dto: GeneratePlanResponseDTO): ScheduledOperationPlan {
        // Convert VVN summaries
        const vvnSummaries: VvnSummary[] = dto.vvnSummaries.map(vvn => ({
            vvnId: vvn.vvnId,
            vesselId: vvn.vesselId,
            vesselName: vvn.vesselName,
            estimatedArrival: new Date(vvn.estimatedArrival),
            estimatedDeparture: new Date(vvn.estimatedDeparture),
            berthId: vvn.berthId
        }));

        // Convert resource assignments
        const resourceAssignments: ResourceAssignment[] = dto.resourceAssignments.map(ra =>
            new ResourceAssignment({
                resourceId: ra.resourceId,
                resourceType: ra.resourceType,
                resourceName: ra.resourceName,
                assignedFrom: new Date(ra.assignedFrom),
                assignedTo: new Date(ra.assignedTo),
                quantity: ra.quantity,
                operationId: ra.operationId
            })
        );

        // Convert planned operations
        const plannedOperations: PlannedOperation[] = dto.plannedOperations.map(op => ({
            operationId: op.operationId,
            cargoType: op.cargoType,
            quantity: op.quantity,
            estimatedDuration: op.estimatedDuration,
            assignedResources: [...op.assignedResources],
            scheduledStart: new Date(op.scheduledStart),
            scheduledEnd: new Date(op.scheduledEnd)
        }));

        // Convert metadata
        const metadata: ScheduledPlanMetadata = {
            creationDate: new Date(dto.metadata.creationDate),
            author: dto.metadata.author,
            authorId: dto.metadata.authorId,
            authorEmail: dto.metadata.authorEmail || 'iarti@system',
            algorithmUsed: dto.metadata.algorithmUsed as AlgorithmType
        };

        return new ScheduledOperationPlan({
            id: dto.id,
            targetDate: new Date(dto.targetDate),
            vvnSummaries,
            resourceAssignments,
            plannedOperations,
            metadata
        });
    }

    /**
     * Convert ScheduledOperationPlan to OperationPlan (Persistence)
     */
    private toPersistenceEntity(scheduledPlan: ScheduledOperationPlan): OperationPlan {
        const metadata = scheduledPlan.getMetadata();
        const vvnSummaries = scheduledPlan.getVvnSummaries();

        // Use first VVN ID as notificationId or generate a placeholder
        const notificationId = vvnSummaries.length > 0
            ? vvnSummaries[0].vvnId
            : `SCHED-${scheduledPlan.getId()}`;

        // Convert PlannedOperations from ScheduledOperationPlan to Operations for OperationPlan
        const plannedOps = scheduledPlan.getPlannedOperations();
        const operations: Operation[] = plannedOps.map((op: PlannedOperation, index: number) => ({
            type: op.cargoType === 'UNLOAD' ? OperationType.UNLOADING : OperationType.LOADING,
            containerIso: op.operationId, // Use operationId as containerIso
            sequenceNumber: index + 1,
            startTime: op.scheduledStart,
            endTime: op.scheduledEnd,
            status: OperationStatus.TO_START_NO_DELAY
        }));

        return new OperationPlan({
            id: new OperationPlanId(scheduledPlan.getId()),
            notificationId: notificationId,
            operations: operations,
            metadata: {
                creationDate: metadata.creationDate,
                author: metadata.author,
                authorId: metadata.authorId,
                authorEmail: metadata.authorEmail,
                algorithmUsed: metadata.algorithmUsed
            }
        });
    }

    /**
     * Record audit information
     */
    private recordAudit(plan: ScheduledOperationPlan, result: SavePlanResult): void {
        const metadata = plan.getMetadata();

        this.logger.info('Audit: Operation plan saved', {
            type: 'OPERATION_PLAN_SAVED',
            planId: plan.getId(),
            savedPlanId: result.savedPlanId,
            targetDate: plan.getTargetDate().toISOString(),
            authorId: metadata.authorId,
            authorEmail: metadata.authorEmail,
            author: metadata.author,
            algorithmUsed: metadata.algorithmUsed,
            creationDate: metadata.creationDate.toISOString(),
            savedAt: result.savedAt.toISOString(),
            vvnCount: plan.getVvnCount(),
            operationsCount: plan.getTotalPlannedOperations(),
            resourceAssignmentsCount: plan.getTotalResourceAssignments()
        });
    }

    /**
     * Convert save result to response DTO
     */
    private toResponseDTO(result: SavePlanResult): SavePlanResponseDTO {
        return {
            success: result.success,
            savedPlanId: result.savedPlanId,
            message: result.message,
            savedAt: result.savedAt.toISOString()
        };
    }
}
