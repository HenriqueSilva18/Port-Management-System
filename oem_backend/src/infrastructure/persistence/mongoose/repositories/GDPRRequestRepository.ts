import { injectable } from 'inversify';
import { GDPRRequest, GDPRRequestType, GDPRRequestStatus } from '../../../../domain/entities/GDPRRequest';
import { GDPRRequestModel, GDPRRequestDocument } from '../schemas/GDPRRequestSchema';
import logger from '../../../../shared/logger/logger';

@injectable()
export class GDPRRequestRepository {
    /**
     * Save a GDPR request
     */
    async save(request: GDPRRequest): Promise<GDPRRequest> {
        const doc = new GDPRRequestModel({
            userId: request.getUserId(),
            type: request.getType(),
            data: request.getData(),
            status: request.getStatus(),
            createdAt: request.getCreatedAt(),
            updatedAt: request.getUpdatedAt()
        });

        const saved = await doc.save();
        return this.mapToEntity(saved);
    }

    /**
     * Find requests by user ID
     */
    async findByUserId(userId: string): Promise<GDPRRequest[]> {
        const docs = await GDPRRequestModel.find({ userId }).sort({ createdAt: -1 }).exec();
        return docs.map(doc => this.mapToEntity(doc));
    }

    /**
     * Find all requests (Admin)
     */
    async findAll(): Promise<GDPRRequest[]> {
        const docs = await GDPRRequestModel.find().sort({ createdAt: -1 }).exec();
        return docs.map(doc => this.mapToEntity(doc));
    }

    /**
     * Update request status
     */
    async findByIdAndUpdateStatus(id: string, status: GDPRRequestStatus): Promise<GDPRRequest | null> {
        const doc = await GDPRRequestModel.findByIdAndUpdate(
            id,
            { status, updatedAt: new Date() },
            { new: true }
        ).exec();

        if (!doc) return null;
        return this.mapToEntity(doc);
    }

    /**
     * Map MongoDB document to domain entity
     */
    private mapToEntity(doc: GDPRRequestDocument): GDPRRequest {
        return new GDPRRequest({
            id: doc._id.toString(),
            userId: doc.userId,
            type: doc.type as GDPRRequestType,
            data: doc.data,
            status: doc.status as GDPRRequestStatus,
            createdAt: doc.createdAt,
            updatedAt: doc.updatedAt
        });
    }
}
