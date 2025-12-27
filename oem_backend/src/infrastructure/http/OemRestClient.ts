/**
 * OEM REST Client
 * 
 * Infrastructure adapter for saving operation plans
 * to the OEM Backend via HTTP/REST.
 * 
 * Implements the IOemApiClient port interface.
 */

import { IOemApiClient, SavePlanResult } from '../../domain/services/IOemApiClient';
import { ScheduledOperationPlan } from '../../domain/entities/ScheduledOperationPlan';
import { Logger } from '../../shared/logger/logger';
import config from '../../config';
import { v4 as uuidv4 } from 'uuid';

/**
 * OEM REST Client Implementation
 */
export class OemRestClient implements IOemApiClient {
    private readonly baseUrl: string;
    private readonly logger: Logger;

    constructor(logger: Logger) {
        this.baseUrl = config.externalServices.oemApiUrl || 'http://localhost:3000/api';
        this.logger = logger;
    }

    /**
     * Save an operation plan to the OEM Backend
     */
    async savePlan(plan: ScheduledOperationPlan): Promise<SavePlanResult> {
        this.logger.info('Saving operation plan to OEM Backend', {
            planId: plan.getId(),
            targetDate: plan.getTargetDate().toISOString()
        });

        try {
            // Convert domain entity to API payload
            const payload = this.toApiPayload(plan);

            // In a real implementation, this would make an HTTP POST request
            // For now, we simulate a successful save
            const savedPlanId = await this.mockSavePlan(payload);

            const result: SavePlanResult = {
                success: true,
                savedPlanId,
                message: 'Operation plan saved successfully',
                savedAt: new Date()
            };

            this.logger.info('Operation plan saved successfully', {
                originalPlanId: plan.getId(),
                savedPlanId: result.savedPlanId
            });

            return result;
        } catch (error) {
            this.logger.error('Failed to save operation plan', error as Error, {
                planId: plan.getId()
            });
            throw new Error(`Failed to save operation plan: ${(error as Error).message}`);
        }
    }

    /**
     * Check if the OEM API is available
     */
    async healthCheck(): Promise<boolean> {
        this.logger.debug('Performing OEM API health check', { baseUrl: this.baseUrl });

        try {
            // In a real implementation, this would make an HTTP GET request to /health
            // For now, we simulate a healthy API
            await this.mockHealthCheck();

            this.logger.debug('OEM API health check passed');
            return true;
        } catch (error) {
            this.logger.warn('OEM API health check failed', { error: (error as Error).message });
            return false;
        }
    }

    /**
     * Convert domain entity to API payload format
     */
    private toApiPayload(plan: ScheduledOperationPlan): Record<string, unknown> {
        const plainPlan = plan.toPlainObject();

        // Transform to the format expected by OEM Backend
        return {
            vesselVisitId: plainPlan.vvnSummaries[0]?.vvnId || 'UNKNOWN',
            plannedOperations: plainPlan.plannedOperations.map(op => ({
                operationId: op.operationId,
                cargoType: op.cargoType,
                quantity: op.quantity,
                estimatedDuration: op.estimatedDuration,
                assignedResources: op.assignedResources,
                scheduledStart: op.scheduledStart,
                scheduledEnd: op.scheduledEnd
            })),
            metadata: {
                creationDate: plainPlan.metadata.creationDate,
                author: plainPlan.metadata.author,
                authorId: plainPlan.metadata.authorId,
                authorEmail: plainPlan.metadata.authorEmail,
                algorithmUsed: plainPlan.metadata.algorithmUsed,
                targetDate: plainPlan.targetDate,
                sourceScheduleId: plainPlan.id
            }
        };
    }

    /**
     * Mock implementation of save plan
     * In production, this would be replaced with actual HTTP call
     */
    private async mockSavePlan(payload: Record<string, unknown>): Promise<string> {
        // Simulate network delay
        await new Promise(resolve => setTimeout(resolve, 100));

        // Generate a saved plan ID in the OEM format
        const savedPlanId = `OPL${String(Math.floor(Math.random() * 10000000)).padStart(7, '0')}`;

        this.logger.debug('Mock save completed', {
            payloadSize: JSON.stringify(payload).length,
            savedPlanId
        });

        return savedPlanId;
    }

    /**
     * Mock implementation of health check
     * In production, this would be replaced with actual HTTP call
     */
    private async mockHealthCheck(): Promise<void> {
        // Simulate network delay
        await new Promise(resolve => setTimeout(resolve, 50));

        // Always return healthy for mock
        // In production, this would check actual API response
    }
}
