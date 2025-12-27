/**
 * Generate Plan Use Case
 * 
 * Application layer service for generating operation plans.
 * Orchestrates fetching VVNs, running the scheduling algorithm,
 * and returning a preview plan for frontend review.
 */

import { v4 as uuidv4 } from 'uuid';
import { Logger } from '../../../shared/logger/logger';
import { ValidationError, BusinessRuleError } from '../../../shared/errors';
import { ISchedulingAlgorithm, AvailableResource } from '../../../domain/services/ISchedulingAlgorithm';
import { IVvnApiClient } from '../../../domain/services/IVvnApiClient';
import { ScheduledOperationPlan, AlgorithmType, VvnSummary, ScheduledPlanMetadata } from '../../../domain/entities/ScheduledOperationPlan';
import { VesselVisitNotification } from '../../../domain/entities/VesselVisitNotification';
import {
    GeneratePlanRequestDTO,
    GeneratePlanResponseDTO,
    VvnSummaryDTO,
    ScheduledPlannedOperationDTO,
    ResourceAssignmentDTO,
    PlanMetadataDTO
} from '../../dtos/SchedulingDTO';

/**
 * Generate Plan Use Case
 */
export class GeneratePlanUseCase {
    constructor(
        private readonly vvnApiClient: IVvnApiClient,
        private readonly schedulingAlgorithms: Map<AlgorithmType, ISchedulingAlgorithm>,
        private readonly logger: Logger
    ) { }

    /**
     * Execute the use case to generate an operation plan
     * 
     * @param request - The request DTO containing target date and algorithm type
     * @returns Promise containing the generated plan response DTO
     */
    async execute(request: GeneratePlanRequestDTO, token?: string): Promise<GeneratePlanResponseDTO> {
        this.logger.info('Generating operation plan', {
            targetDate: request.targetDate,
            algorithmType: request.algorithmType
        });

        try {
            // 1. Validate input
            this.validateRequest(request);

            // 2. Parse target date
            const targetDate = this.parseDate(request.targetDate);

            // 3. Get the scheduling algorithm
            const algorithm = this.getAlgorithm(request.algorithmType);
            this.logger.info(`Using scheduling algorithm: ${algorithm.constructor.name}`, {
                requestedType: request.algorithmType,
                implementation: algorithm.constructor.name
            });

            // 4. Fetch VVNs for the target date
            const vvns = await this.fetchVvns(targetDate, token);

            if (vvns.length === 0) {
                this.logger.warn('No VVNs found for target date', { targetDate: request.targetDate });
            }

            // 5. Get available resources (mock data for now)
            const availableResources = this.getAvailableResources(targetDate);

            // 6. Run the scheduling algorithm
            const schedulingResult = await algorithm.schedule(vvns, availableResources, token);

            // 7. Build the scheduled operation plan
            const plan = this.buildScheduledPlan({
                targetDate,
                vvns,
                schedulingResult,
                request
            });

            // 8. Convert to response DTO
            const response = this.toResponseDTO(plan, schedulingResult.warnings);

            this.logger.info('Operation plan generated successfully', {
                planId: response.id,
                vvnCount: response.vvnCount,
                operationsCount: response.plannedOperations.length
            });

            return response;

        } catch (error) {
            this.logger.error('Error generating operation plan', error as Error, { request });
            throw error;
        }
    }

    /**
     * Validate the request DTO
     */
    private validateRequest(request: GeneratePlanRequestDTO): void {
        if (!request.targetDate || request.targetDate.trim().length === 0) {
            throw new ValidationError('targetDate', 'Target date is required');
        }

        const validAlgorithms: AlgorithmType[] = ['simple', 'optimal', 'heuristic', 'genetic'];
        if (!validAlgorithms.includes(request.algorithmType)) {
            throw new ValidationError('algorithmType', `Algorithm type must be one of: ${validAlgorithms.join(', ')}`);
        }

        if (!request.authorId || request.authorId.trim().length === 0) {
            throw new ValidationError('authorId', 'Author ID is required');
        }

        if (!request.authorEmail || request.authorEmail.trim().length === 0) {
            this.logger.warn('Author email missing in request, defaulting to system');
            // Allow missing email for now, will default later
        }

        if (!request.authorName || request.authorName.trim().length === 0) {
            throw new ValidationError('authorName', 'Author name is required');
        }
    }

    /**
     * Parse and validate the target date
     */
    private parseDate(dateString: string): Date {
        // Expected format: YYYY-MM-DD
        const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

        if (!dateRegex.test(dateString)) {
            throw new ValidationError('targetDate', 'Target date must be in YYYY-MM-DD format');
        }

        const date = new Date(dateString + 'T00:00:00.000Z');

        if (isNaN(date.getTime())) {
            throw new ValidationError('targetDate', 'Invalid date value');
        }

        return date;
    }

    /**
     * Get the appropriate scheduling algorithm
     */
    private getAlgorithm(algorithmType: AlgorithmType): ISchedulingAlgorithm {
        const algorithm = this.schedulingAlgorithms.get(algorithmType);

        if (!algorithm) {
            throw new BusinessRuleError(`Scheduling algorithm '${algorithmType}' is not available`);
        }

        return algorithm;
    }

    /**
     * Fetch VVNs for the target date
     */
    private async fetchVvns(targetDate: Date, token?: string): Promise<VesselVisitNotification[]> {
        try {
            return await this.vvnApiClient.getVvnsByDate(targetDate, token);
        } catch (error) {
            this.logger.error('Failed to fetch VVNs from external API', error as Error);
            throw new BusinessRuleError('Unable to fetch vessel visit notifications. Please try again later.');
        }
    }

    /**
     * Get available resources for scheduling
     * Note: In a real implementation, this would fetch from a resource management API
     */
    private getAvailableResources(targetDate: Date): AvailableResource[] {
        // Mock available resources for the target date
        const dayStart = new Date(targetDate);
        dayStart.setUTCHours(0, 0, 0, 0);

        const dayEnd = new Date(targetDate);
        dayEnd.setUTCHours(23, 59, 59, 999);

        return [
            {
                id: 'CRANE-001',
                type: 'CRANE',
                name: 'Gantry Crane 1',
                capacity: 40,
                availableFrom: dayStart,
                availableTo: dayEnd
            },
            {
                id: 'CRANE-002',
                type: 'CRANE',
                name: 'Gantry Crane 2',
                capacity: 40,
                availableFrom: dayStart,
                availableTo: dayEnd
            },
            {
                id: 'TUG-001',
                type: 'TUGBOAT',
                name: 'Tugboat Alpha',
                capacity: 1,
                availableFrom: dayStart,
                availableTo: dayEnd
            },
            {
                id: 'TUG-002',
                type: 'TUGBOAT',
                name: 'Tugboat Beta',
                capacity: 1,
                availableFrom: dayStart,
                availableTo: dayEnd
            },
            {
                id: 'PILOT-001',
                type: 'PILOT',
                name: 'Harbor Pilot Team A',
                capacity: 1,
                availableFrom: dayStart,
                availableTo: dayEnd
            },
            {
                id: 'WORKERS-001',
                type: 'WORKER_TEAM',
                name: 'Dock Workers Team 1',
                capacity: 10,
                availableFrom: dayStart,
                availableTo: dayEnd
            },
            {
                id: 'WORKERS-002',
                type: 'WORKER_TEAM',
                name: 'Dock Workers Team 2',
                capacity: 10,
                availableFrom: dayStart,
                availableTo: dayEnd
            }
        ];
    }

    /**
     * Build the scheduled operation plan entity
     */
    private buildScheduledPlan(params: {
        targetDate: Date;
        vvns: VesselVisitNotification[];
        schedulingResult: { plannedOperations: any[]; resourceAssignments: any[] };
        request: GeneratePlanRequestDTO;
    }): ScheduledOperationPlan {
        const { targetDate, vvns, schedulingResult, request } = params;

        // Create VVN summaries
        const vvnSummaries: VvnSummary[] = vvns.map(vvn => ({
            vvnId: vvn.getId(),
            vesselId: vvn.getVesselId(),
            vesselName: vvn.getVesselName(),
            estimatedArrival: vvn.getEstimatedArrival(),
            estimatedDeparture: vvn.getEstimatedDeparture(),
            berthId: vvn.getBerthId()
        }));

        // Create metadata
        const metadata: ScheduledPlanMetadata = {
            creationDate: new Date(),
            author: request.authorName,
            authorId: request.authorId,
            authorEmail: request.authorEmail || 'iarti@system',
            algorithmUsed: request.algorithmType
        };

        // Generate plan ID
        const randomSuffix = Math.floor(Math.random() * 10000000).toString().padStart(7, '0');
        const planId = `OPL${randomSuffix}`;

        return new ScheduledOperationPlan({
            id: planId,
            targetDate,
            vvnSummaries,
            resourceAssignments: schedulingResult.resourceAssignments,
            plannedOperations: schedulingResult.plannedOperations,
            metadata
        });
    }

    /**
     * Convert the scheduled plan to response DTO
     */
    private toResponseDTO(plan: ScheduledOperationPlan, warnings: string[]): GeneratePlanResponseDTO {
        const plainPlan = plan.toPlainObject();

        const vvnSummaries: VvnSummaryDTO[] = plainPlan.vvnSummaries;

        const plannedOperations: ScheduledPlannedOperationDTO[] = plainPlan.plannedOperations;

        const resourceAssignments: ResourceAssignmentDTO[] = plainPlan.resourceAssignments;

        const metadata: PlanMetadataDTO = plainPlan.metadata;

        return {
            id: plainPlan.id,
            targetDate: plainPlan.targetDate,
            vvnCount: vvnSummaries.length,
            vvnSummaries,
            plannedOperations,
            resourceAssignments,
            metadata,
            warnings
        };
    }
}
