/**
 * Vessel Info Lookup Service
 * 
 * Service to fetch vessel information from the C# backend
 * for populating vesselInfo in operation plans (US 4.1.3)
 */

import { Logger } from '../../shared/logger/logger';
import config from '../../config';

export interface VesselInfoLookup {
    imo: string;
    name: string;
    assignedDock: string;
}

/**
 * Service to lookup vessel information from notification and vessel record
 */
export class VesselInfoLookupService {
    private readonly baseUrl: string;
    private readonly logger: Logger;

    constructor(logger: Logger) {
        // Use different URLs based on environment - both from .env
        // Dev: MASTER_DATA_API_URL (http://localhost:5005/api)
        // Prod: MASTER_DATA_API_URL_PROD (https://vs-gate.dei.isep.ipp.pt:10926/api)
        if (config.server.isProduction) {
            this.baseUrl = config.externalServices.masterDataApiUrlProd || config.externalServices.masterDataApiUrl || '';
        } else {
            this.baseUrl = config.externalServices.masterDataApiUrl || '';
        }

        this.logger = logger;
        this.logger.info('VesselInfoLookupService initialized', {
            baseUrl: this.baseUrl,
            env: config.server.nodeEnv
        });
    }

    /**
     * Get vessel info for a notification ID
     * Fetches notification to get vesselIMO and assignedDock, then fetches vessel record to get name
     */
    async getVesselInfoByNotificationId(notificationId: string, token?: string): Promise<VesselInfoLookup | undefined> {
        this.logger.info('Looking up vessel info for notification', { notificationId });

        try {
            const headers: Record<string, string> = {
                'Content-Type': 'application/json'
            };

            if (token) {
                headers['Authorization'] = token;
            }

            // Step 1: Fetch notification to get vesselIMO and assignedDock
            const notificationUrl = `${this.baseUrl}/Notification/${notificationId}`;
            const notificationResponse = await fetch(notificationUrl, { method: 'GET', headers });

            if (!notificationResponse.ok) {
                this.logger.warn('Failed to fetch notification', {
                    notificationId,
                    status: notificationResponse.status
                });
                return undefined;
            }

            // Handle both PascalCase (C# default) and camelCase property names
            const notification = await notificationResponse.json() as Record<string, unknown>;
            const vesselIMO = (notification.vesselIMO || notification.VesselIMO) as string | undefined;
            const assignedDock = (notification.assignedDock || notification.AssignedDock) as string | undefined;
            
            this.logger.debug('Notification response parsed', { 
                notificationId,
                vesselIMO, 
                assignedDock,
                rawKeys: Object.keys(notification)
            });

            if (!vesselIMO) {
                this.logger.warn('Notification has no vesselIMO', { notificationId });
                return undefined;
            }

            // Step 2: Fetch vessel record to get name
            const vesselUrl = `${this.baseUrl}/VesselRecord/${vesselIMO}`;
            const vesselResponse = await fetch(vesselUrl, { method: 'GET', headers });

            if (!vesselResponse.ok) {
                this.logger.warn('Failed to fetch vessel record', {
                    vesselIMO,
                    status: vesselResponse.status
                });
                // Return IMO only if vessel record fetch fails
                return { imo: vesselIMO, name: 'Unknown', assignedDock: assignedDock || '' };
            }

            // Handle both PascalCase (C# default) and camelCase property names
            const vesselRecord = await vesselResponse.json() as Record<string, unknown>;
            const vesselName = (vesselRecord.name || vesselRecord.Name || 'Unknown') as string;

            this.logger.info('Vessel info retrieved successfully', {
                notificationId,
                imo: vesselIMO,
                name: vesselName,
                dock: assignedDock
            });

            return {
                imo: vesselIMO,
                name: vesselName,
                assignedDock: assignedDock || ''
            };
        } catch (error) {
            this.logger.error('Error looking up vessel info', error as Error, { notificationId });
            return undefined;
        }
    }
}

