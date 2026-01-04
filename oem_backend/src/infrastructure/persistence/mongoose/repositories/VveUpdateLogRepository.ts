/**
 * VVE Update Log Repository Implementation
 * MongoDB implementation of IVveUpdateLogRepository
 */

import { VveUpdateLog, VveUpdateType, DockDiscrepancy } from '../../../../domain/entities/VveUpdateLog';
import { IVveUpdateLogRepository } from '../../../../domain/repositories/IVveUpdateLogRepository';
import { VveUpdateLogModel, IVveUpdateLogDocument } from '../schemas/VveUpdateLogSchema';

export class VveUpdateLogRepository implements IVveUpdateLogRepository {
    /**
     * Save a new update log entry
     */
    async save(log: VveUpdateLog): Promise<VveUpdateLog> {
        const document = new VveUpdateLogModel({
            _id: log.getId(),
            vveId: log.getVveId(),
            updateType: log.getUpdateType(),
            previousValues: log.getPreviousValues(),
            newValues: log.getNewValues(),
            dockDiscrepancy: log.getDockDiscrepancy(),
            author: log.getAuthor(),
            timestamp: log.getTimestamp(),
        });

        const saved = await document.save();
        return this.toDomain(saved);
    }

    /**
     * Find all update logs for a specific VVE
     */
    async findByVveId(vveId: string): Promise<VveUpdateLog[]> {
        const documents = await VveUpdateLogModel.find({ vveId })
            .sort({ timestamp: -1 })
            .exec();

        return documents.map((doc) => this.toDomain(doc));
    }

    /**
     * Count update logs for a specific VVE
     */
    async countByVveId(vveId: string): Promise<number> {
        return VveUpdateLogModel.countDocuments({ vveId }).exec();
    }

    /**
     * Find all update logs
     */
    async findAll(limit: number = 100): Promise<VveUpdateLog[]> {
        const documents = await VveUpdateLogModel.find()
            .sort({ timestamp: -1 })
            .limit(limit)
            .exec();

        return documents.map((doc) => this.toDomain(doc));
    }

    /**
     * Convert MongoDB document to domain entity
     */
    private toDomain(doc: IVveUpdateLogDocument): VveUpdateLog {
        const dockDiscrepancy: DockDiscrepancy | null = doc.dockDiscrepancy
            ? {
                plannedDockId: doc.dockDiscrepancy.plannedDockId,
                actualDockId: doc.dockDiscrepancy.actualDockId,
                warning: doc.dockDiscrepancy.warning,
            }
            : null;

        return new VveUpdateLog({
            id: doc._id,
            vveId: doc.vveId,
            updateType: doc.updateType as VveUpdateType,
            previousValues: doc.previousValues || {},
            newValues: doc.newValues || {},
            dockDiscrepancy,
            author: doc.author,
            timestamp: doc.timestamp,
        });
    }
}
