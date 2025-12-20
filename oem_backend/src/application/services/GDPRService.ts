import { injectable, inject } from 'inversify';
import { GDPRRequest, GDPRRequestType, GDPRRequestStatus } from '../../domain/entities/GDPRRequest';
import { GDPRRequestRepository } from '../../infrastructure/persistence/mongoose/repositories/GDPRRequestRepository';
import { Logger } from '../../shared/logger/logger';

@injectable()
export class GDPRService {
    constructor(
        private gdprRepo: GDPRRequestRepository,
        @inject('Logger') private logger: Logger
    ) { }

    /**
     * Export all personal data for a user
     */
    async exportUserData(userId: string): Promise<any> {
        this.logger.info(`Exporting data for user ${userId}`);

        const data = {
            userId: userId,
            generatedAt: new Date(),
            personalData: {
                note: "User profile data is managed by the external Identity Provider."
            },
            activityLogs: [], // TODO: Integrate AuditLogRepo
            consents: [] // TODO: Integrate PolicyRepo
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
}

