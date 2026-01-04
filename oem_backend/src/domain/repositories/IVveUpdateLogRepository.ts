/**
 * VVE Update Log Repository Interface
 * Domain layer interface for VVE update log persistence
 */

import { VveUpdateLog } from '../entities/VveUpdateLog';

export interface IVveUpdateLogRepository {
    /**
     * Save a new update log entry
     */
    save(log: VveUpdateLog): Promise<VveUpdateLog>;

    /**
     * Find all update logs for a specific VVE
     */
    findByVveId(vveId: string): Promise<VveUpdateLog[]>;

    /**
     * Count update logs for a specific VVE
     */
    countByVveId(vveId: string): Promise<number>;

    /**
     * Find all update logs
     */
    findAll(limit: number): Promise<VveUpdateLog[]>;
}
