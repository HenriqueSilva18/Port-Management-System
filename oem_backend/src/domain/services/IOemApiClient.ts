import { ScheduledOperationPlan } from '../entities/ScheduledOperationPlan';

/**
 * Result of saving a plan to OEM
 */
export interface SavePlanResult {
    success: boolean;
    savedPlanId: string;
    message: string;
    savedAt: Date;
}

/**
 * OEM API Client Interface
 * 
 * Port for saving operation plans to the OEM Backend via REST API.
 * Implementation will be in the infrastructure layer.
 * 
 * @interface IOemApiClient
 */
export interface IOemApiClient {
    /**
     * Save an operation plan to the OEM Backend
     * 
     * @param plan - The ScheduledOperationPlan to be saved
     * @returns Promise containing the save result
     * @throws ExternalApiError if the API call fails
     */
    savePlan(plan: ScheduledOperationPlan): Promise<SavePlanResult>;

    /**
     * Check if the OEM API is available
     * 
     * @returns Promise containing true if the API is reachable
     */
    healthCheck(): Promise<boolean>;
}

/**
 * Symbol for dependency injection
 */
export const OEM_API_CLIENT_TOKEN = Symbol.for('IOemApiClient');
