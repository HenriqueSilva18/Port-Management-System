/**
 * List Plans Use Case
 * 
 * Application layer service for listing saved operation plans.
 * Retrieves plans from the repository with optional filtering and pagination.
 */

import { Logger } from '../../../shared/logger/logger';
import { IOperationPlanRepository, PlanFilters, Pagination } from '../../../domain/repositories/IOperationPlanRepository';
import { OperationPlan } from '../../../domain/entities/OperationPlan';

/**
 * Request DTO for listing plans
 */
export interface ListPlansRequestDTO {
    page?: number;
    limit?: number;
    vesselVisitId?: string;
    createdAfter?: string;
    createdBefore?: string;
}

/**
 * Plan summary DTO for list response
 */
export interface PlanSummaryDTO {
    id: string;
    targetDate: string;
    vesselVisitId: string;
    vvnCount: number;
    operationsCount: number;
    createdAt: string;
    updatedAt: string;
    metadata?: {
        creationDate: string;
        author: string;
        authorId: string;
        algorithmUsed: string;
    };
    status: string;
    vvnSummaries?: Array<{
        vvnId: string;
        vesselId: string;
        vesselName: string;
        estimatedArrival: string;
        estimatedDeparture: string;
        berthId: string;
    }>;
    plannedOperations?: Array<{
        operationId: string;
        cargoType: string;
        quantity: number;
        estimatedDuration: number;
        assignedResources: string[];
        scheduledStart: string;
        scheduledEnd: string;
    }>;
}

/**
 * Response DTO for listing plans
 */
export interface ListPlansResponseDTO {
    data: PlanSummaryDTO[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}

/**
 * List Plans Use Case
 */
export class ListPlansUseCase {
    constructor(
        private readonly planRepository: IOperationPlanRepository,
        private readonly logger: Logger
    ) { }

    /**
     * Execute the use case to list operation plans
     */
    async execute(request: ListPlansRequestDTO): Promise<ListPlansResponseDTO> {
        this.logger.info('Listing operation plans', {
            page: request.page,
            limit: request.limit
        });

        try {
            const page = request.page || 1;
            const limit = request.limit || 10;

            // Build filters
            const filters: PlanFilters = {};
            if (request.vesselVisitId) {
                filters.vesselVisitId = request.vesselVisitId;
            }
            if (request.createdAfter) {
                filters.createdAfter = new Date(request.createdAfter);
            }
            if (request.createdBefore) {
                filters.createdBefore = new Date(request.createdBefore);
            }

            // Get paginated plans
            const pagination: Pagination = { page, limit };
            const plans = await this.planRepository.findAll(filters, pagination);
            const total = await this.planRepository.count(filters);

            // Convert to DTOs
            const data = plans.map(plan => this.toDTO(plan));

            const response: ListPlansResponseDTO = {
                data,
                pagination: {
                    page,
                    limit,
                    total,
                    totalPages: Math.ceil(total / limit)
                }
            };

            this.logger.info('Operation plans listed successfully', {
                count: data.length,
                total,
                page
            });

            return response;

        } catch (error) {
            this.logger.error('Error listing operation plans', error as Error);
            throw error;
        }
    }

    /**
     * Convert domain entity to DTO
     */
    private toDTO(plan: OperationPlan): PlanSummaryDTO {
        const metadata = plan.getMetadata();

        return {
            id: plan.getId().getValue(),
            targetDate: plan.getTargetDate().toISOString(),
            vesselVisitId: plan.getVesselVisitId(),
            vvnCount: plan.getVvnCount(),
            operationsCount: plan.getPlannedOperations().length,
            createdAt: plan.getCreatedAt().toISOString(),
            updatedAt: plan.getUpdatedAt().toISOString(),
            metadata: {
                creationDate: metadata.creationDate.toISOString(),
                author: metadata.author,
                authorId: metadata.authorId,
                algorithmUsed: metadata.algorithmUsed
            },
            status: 'SAVED',
            vvnSummaries: plan.getVvnSummaries().map(v => ({
                vvnId: v.vvnId,
                vesselId: v.vesselId,
                vesselName: v.vesselName,
                estimatedArrival: v.estimatedArrival.toISOString(),
                estimatedDeparture: v.estimatedDeparture.toISOString(),
                berthId: v.berthId
            })),
            plannedOperations: plan.getPlannedOperations().map(op => ({
                operationId: op.operationId,
                cargoType: op.cargoType,
                quantity: op.quantity,
                estimatedDuration: op.estimatedDuration,
                assignedResources: op.assignedResources,
                scheduledStart: op.scheduledStart.toISOString(),
                scheduledEnd: op.scheduledEnd.toISOString()
            }))
        };
    }
}
