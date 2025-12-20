import { VesselVisitNotification } from '../entities/VesselVisitNotification';

/**
 * VVN API Client Interface
 * 
 * Port for fetching Vessel Visit Notifications from external API.
 * Implementation will be in the infrastructure layer.
 * 
 * @interface IVvnApiClient
 */
export interface IVvnApiClient {
    /**
     * Get all VVNs scheduled for a specific date
     * 
     * @param date - The target date for fetching VVNs
     * @returns Promise containing array of VesselVisitNotification entities
     * @throws ExternalApiError if the API call fails
     */
    getVvnsByDate(date: Date, token?: string): Promise<VesselVisitNotification[]>;

    /**
     * Get a specific VVN by ID
     * 
     * @param id - The VVN identifier
     * @returns Promise containing the VesselVisitNotification or null if not found
     * @throws ExternalApiError if the API call fails
     */
    getVvnById(id: string): Promise<VesselVisitNotification | null>;
}

/**
 * Symbol for dependency injection
 */
export const VVN_API_CLIENT_TOKEN = Symbol.for('IVvnApiClient');
