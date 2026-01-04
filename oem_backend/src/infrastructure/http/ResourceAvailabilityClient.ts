/**
 * Resource Availability Client
 * 
 * HTTP client for fetching crane and staff availability
 * from the C# backend via REST API calls.
 */

import config from '../../config';
import logger from '../../shared/logger/logger';

/**
 * Operational Window DTO from C# backend
 */
export interface OperationalWindowDTO {
    day: string;        // "Monday", "TUESDAY", etc.
    startTime: string;  // "08:00"
    endTime: string;    // "20:00"
}

/**
 * Physical Resource (Crane) DTO from C# backend
 */
export interface PhysicalResourceDTO {
    code: string;
    description: string;
    type: string;
    containersPerHour?: number;
    containersPerTrip?: number;
    avgSpeedPerHour?: number;
    assignedArea?: string;
    status: string;
    setupTimeMinutes: number;
    requiredStaff: Record<string, number>;
    operationalWindows: OperationalWindowDTO[];
}

/**
 * Staff Member DTO from C# backend
 */
export interface StaffMemberDTO {
    mecanographicNumber: string;
    name: string;
    email: string;
    phone: string;
    currentStatus: string;
    qualifications: { code: string; name: string; description: string }[];
    operationalWindows: OperationalWindowDTO[];
}

/**
 * Resource Availability Client
 * Fetches resource data from the C# backend exclusively via REST API
 */
export class ResourceAvailabilityClient {
    private readonly baseUrl: string;

    constructor() {
        // Use the C# backend URL from config
        // Use masterDataApiUrl which points to the C# backend
        this.baseUrl = config.externalServices?.masterDataApiUrl || 'http://localhost:5000';
    }

    /**
     * Fetch all physical resources (cranes) from C# backend
     * GET /api/PhysicalResource
     */
    async getPhysicalResources(token?: string): Promise<PhysicalResourceDTO[]> {
        const url = `${this.baseUrl}/api/PhysicalResource`;

        logger.info('Fetching physical resources from C# backend', { url });

        try {
            const headers: Record<string, string> = {
                'Content-Type': 'application/json',
            };

            if (token) {
                headers['Authorization'] = `Bearer ${token}`;
            }

            const response = await fetch(url, {
                method: 'GET',
                headers,
            });

            if (!response.ok) {
                const errorText = await response.text();
                logger.error('Failed to fetch physical resources', undefined, {
                    status: response.status,
                    error: errorText,
                });
                return [];
            }

            const resources = (await response.json()) as PhysicalResourceDTO[];

            logger.info('Physical resources fetched successfully', {
                count: resources.length,
            });

            return resources;
        } catch (error) {
            logger.error('Error fetching physical resources', error instanceof Error ? error : undefined);
            return [];
        }
    }

    /**
     * Fetch all staff members from C# backend
     * GET /api/StaffMember
     */
    async getStaffMembers(token?: string): Promise<StaffMemberDTO[]> {
        const url = `${this.baseUrl}/api/StaffMember`;

        logger.info('Fetching staff members from C# backend', { url });

        try {
            const headers: Record<string, string> = {
                'Content-Type': 'application/json',
            };

            if (token) {
                headers['Authorization'] = `Bearer ${token}`;
            }

            const response = await fetch(url, {
                method: 'GET',
                headers,
            });

            if (!response.ok) {
                const errorText = await response.text();
                logger.error('Failed to fetch staff members', undefined, {
                    status: response.status,
                    error: errorText,
                });
                return [];
            }

            const staff = (await response.json()) as StaffMemberDTO[];

            logger.info('Staff members fetched successfully', {
                count: staff.length,
            });

            return staff;
        } catch (error) {
            logger.error('Error fetching staff members', error instanceof Error ? error : undefined);
            return [];
        }
    }

    /**
     * Get a specific crane by code
     */
    async getCraneByCode(code: string, token?: string): Promise<PhysicalResourceDTO | null> {
        const resources = await this.getPhysicalResources(token);
        return resources.find(r => r.code === code && r.type.toUpperCase() === 'CRANE') || null;
    }

    /**
     * Get a specific staff member by mecanographic number
     */
    async getStaffByNumber(mecanographicNumber: string, token?: string): Promise<StaffMemberDTO | null> {
        const staff = await this.getStaffMembers(token);
        return staff.find(s => s.mecanographicNumber === mecanographicNumber) || null;
    }
}
