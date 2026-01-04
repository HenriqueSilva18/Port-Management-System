import { Schema, model, Document } from 'mongoose';

/**
 * Dock Discrepancy subdocument interface
 */
export interface IDockDiscrepancyDocument {
    plannedDockId: string;
    actualDockId: string;
    warning: string;
}

/**
 * VVE Update Log document interface
 */
export interface IVveUpdateLogDocument extends Omit<Document, '_id'> {
    _id: string;
    vveId: string;
    updateType: 'BERTH_DOCK' | 'ARRIVAL' | 'DEPARTURE' | 'OPERATIONS' | 'STATUS';
    previousValues: Record<string, any>;
    newValues: Record<string, any>;
    dockDiscrepancy?: IDockDiscrepancyDocument;
    author: string;
    timestamp: Date;
}

/**
 * Dock Discrepancy subdocument schema
 */
const DockDiscrepancySchema = new Schema<IDockDiscrepancyDocument>(
    {
        plannedDockId: { type: String, required: true },
        actualDockId: { type: String, required: true },
        warning: { type: String, required: true },
    },
    { _id: false }
);

/**
 * VVE Update Log schema
 */
const VveUpdateLogSchema = new Schema<IVveUpdateLogDocument>(
    {
        _id: { type: String, required: true },
        vveId: { type: String, required: true, index: true },
        updateType: {
            type: String,
            enum: ['BERTH_DOCK', 'ARRIVAL', 'DEPARTURE', 'OPERATIONS', 'STATUS'],
            required: true,
            index: true,
        },
        previousValues: { type: Schema.Types.Mixed, default: {} },
        newValues: { type: Schema.Types.Mixed, default: {} },
        dockDiscrepancy: { type: DockDiscrepancySchema },
        author: { type: String, required: true },
        timestamp: { type: Date, required: true, default: Date.now, index: true },
    },
    {
        collection: 'vve_update_logs',
    }
);

// Indexes for common queries
VveUpdateLogSchema.index({ vveId: 1, timestamp: -1 });
VveUpdateLogSchema.index({ updateType: 1, timestamp: -1 });

// Export model
export const VveUpdateLogModel = model<IVveUpdateLogDocument>(
    'VveUpdateLog',
    VveUpdateLogSchema
);
