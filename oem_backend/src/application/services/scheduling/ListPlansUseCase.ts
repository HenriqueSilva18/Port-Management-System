/**
 * List Plans Use Case
 * 
 * Application layer service for listing saved operation plans.
 * Retrieves plans from the repository with optional filtering and pagination.
 */

import { Logger } from '../../../shared/logger/logger';
import { IOperationPlanRepository, PlanFilters, Pagination } from '../../../domain/repositories/IOperationPlanRepository';
import { OperationPlan, Operation } from '../../../domain/entities/OperationPlan';

/**
 * Request DTO for listing plans
 */
export interface ListPlansRequestDTO {
    page?: number;
    limit?: number;
    notificationId?: string;
    createdAfter?: string;
    createdBefore?: string;
}

/**
 * Plan summary DTO for list response
 */
export interface PlanSummaryDTO {
    id: string;
    notificationId: string;
    operationsCount: number;
    loadingCount: number;
    unloadingCount: number;
    createdAt: string;
    updatedAt: string;
    metadata?: {
        creationDate: string;
        author: string;
        authorId: string;
        authorEmail: string;
        algorithmUsed: string;
    };
    status: string;
    operations?: Array<{
        type: string;
        containerIso: string;
        sequenceNumber: number;
        startTime: string;
        endTime: string;
        status: string;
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
            if (request.notificationId) {
                filters.notificationId = request.notificationId;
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
        const operations = plan.getOperations();

        return {
            id: plan.getId().getValue(),
            notificationId: plan.getNotificationId(),
            operationsCount: operations.length,
            loadingCount: operations.filter((op: Operation) => op.type === 'LOADING').length,
            unloadingCount: operations.filter((op: Operation) => op.type === 'UNLOADING').length,
            createdAt: plan.getCreatedAt().toISOString(),
            updatedAt: plan.getUpdatedAt().toISOString(),
            metadata: {
                creationDate: metadata.creationDate.toISOString(),
                author: metadata.author,
                authorId: metadata.authorId,
                authorEmail: metadata.authorEmail,
                algorithmUsed: metadata.algorithmUsed
            },
            status: plan.isComplete() ? 'COMPLETED' : 'ACTIVE',
            operations: plan.getOperationsSorted().map((op: Operation) => ({
                type: op.type,
                containerIso: op.containerIso,
                sequenceNumber: op.sequenceNumber,
                startTime: op.startTime.toISOString(),
                endTime: op.endTime.toISOString(),
                status: op.status
            }))
        };
    }
}
