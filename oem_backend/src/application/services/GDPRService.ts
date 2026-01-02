import { injectable, inject } from 'inversify';
import { GDPRRequest, GDPRRequestType, GDPRRequestStatus } from '../../domain/entities/GDPRRequest';
import { GDPRRequestRepository } from '../../infrastructure/persistence/mongoose/repositories/GDPRRequestRepository';
import { AuditLogRepository } from '../../infrastructure/persistence/mongoose/repositories/AuditLogRepository';
import { PrivacyPolicyRepository } from '../../infrastructure/persistence/mongoose/repositories/PrivacyPolicyRepository';
import { Logger } from '../../shared/logger/logger';
import config from '../../config';

/**
 * User profile data from the main backend
 * C# typically serializes with camelCase: id, email, name, role, status
 */
interface UserProfileData {
    id?: string;
    email?: string;
    name?: string;
    role?: string;
    status?: string;
}

@injectable()
export class GDPRService {
    constructor(
        private gdprRepo: GDPRRequestRepository,
        private auditLogRepo: AuditLogRepository,
        private privacyPolicyRepo: PrivacyPolicyRepository,
        @inject('Logger') private logger: Logger
    ) { }

    /**
     * Fetch user profile data from the main backend API using /users/me endpoint
     * This uses the user's own token to get their own profile
     * @param token The JWT token for authentication
     */
    private async fetchUserProfileFromBackend(token: string): Promise<UserProfileData | null> {
        try {
            const backendUrl = config.externalServices.masterDataApiUrl || 'http://localhost:5005/api';
            this.logger.info(`Fetching user profile from ${backendUrl}/users/me`);

            const response = await fetch(`${backendUrl}/users/me`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
            });

            if (!response.ok) {
                this.logger.warn('Failed to fetch user profile from backend', {
                    status: response.status,
                    statusText: response.statusText
                });
                return null;
            }

            const userData = await response.json();
            this.logger.info('Received user profile from backend', { userData });
            return userData as UserProfileData;
        } catch (error) {
            this.logger.error('Error fetching user profile from backend', error instanceof Error ? error : undefined);
            return null;
        }
    }

    /**
     * Export all personal data for a user
     * @param userId The user ID
     * @param token The JWT token for authentication (to fetch user profile from C# backend)
     */
    async exportUserData(userId: string, token?: string): Promise<any> {
        this.logger.info(`Exporting data for user ${userId}`);

        // Fetch parallel data
        const [activityLogs, consents, userProfile] = await Promise.all([
            this.auditLogRepo.findByUserId(userId),
            this.privacyPolicyRepo.findUserAcceptances(userId),
            token ? this.fetchUserProfileFromBackend(token) : Promise.resolve(null)
        ]);

        // Build personal data section
        const personalData: any = {};

        if (userProfile && Object.keys(userProfile).length > 0) {
            // Include user profile data from the main backend (camelCase from C#)
            if (userProfile.id) personalData.userId = userProfile.id;
            if (userProfile.email) personalData.email = userProfile.email;
            if (userProfile.name) personalData.name = userProfile.name;
            if (userProfile.role) personalData.role = userProfile.role;
            if (userProfile.status) personalData.status = userProfile.status;

            // If still empty after checking lowercase, log what we actually got
            if (Object.keys(personalData).length === 0) {
                this.logger.warn('User profile received but fields not mapped', { userProfile });
                personalData.rawProfile = userProfile;
            }
        } else {
            // Fallback note if we couldn't fetch user data
            personalData.note = "User profile data could not be retrieved from the Identity Provider.";
        }

        const data = {
            userId: userId,
            generatedAt: new Date(),
            personalData: personalData,
            activityLogs: activityLogs,
            consents: consents
        };

        return data;
    }

    /**
     * Create a new GDPR request
     */
    async createRequest(userId: string, type: GDPRRequestType, data: string): Promise<GDPRRequest> {
        this.logger.info(`Creating GDPR request for user ${userId}`);

        const request = new GDPRRequest({
            userId,
            type,
            data
        });

        return await this.gdprRepo.save(request);
    }

    /**
     * Find requests by user ID
     */
    async findRequestsByUserId(userId: string): Promise<GDPRRequest[]> {
        return this.gdprRepo.findByUserId(userId);
    }

    /**
     * Get all requests (Admin)
     */
    async getAllRequests(): Promise<GDPRRequest[]> {
        return this.gdprRepo.findAll();
    }

    /**
     * Update request status (Admin)
     */
    async updateRequestStatus(id: string, status: GDPRRequestStatus): Promise<GDPRRequest | null> {
        this.logger.info(`Updating GDPR request ${id} to status ${status}`);
        return this.gdprRepo.findByIdAndUpdateStatus(id, status);
    }
}
