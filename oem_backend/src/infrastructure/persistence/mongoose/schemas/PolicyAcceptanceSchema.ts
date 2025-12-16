import { Schema, model, Document } from 'mongoose';

/**
 * Policy Acceptance document interface
 */
export interface IPolicyAcceptanceDocument extends Omit<Document, '_id'> {
    _id: string;
    userId: string;
    policyVersionId: string;
    acceptedAt: Date;
    ipAddress: string;
}

/**
 * Policy Acceptance schema
 */
const PolicyAcceptanceSchema = new Schema<IPolicyAcceptanceDocument>(
    {
        _id: { type: String, required: true },
        userId: { type: String, required: true, index: true },
        policyVersionId: { type: String, required: true, ref: 'PrivacyPolicy', index: true },
        acceptedAt: { type: Date, default: Date.now },
        ipAddress: { type: String, required: true }
    },
    {
        collection: 'policyAcceptances',
        timestamps: false
    }
);

// Compound index for finding user's acceptance of a policy
PolicyAcceptanceSchema.index({ userId: 1, policyVersionId: 1 }, { unique: true });

// Index for finding latest acceptance by user
PolicyAcceptanceSchema.index({ userId: 1, acceptedAt: -1 });

// Export model
export const PolicyAcceptanceModel = model<IPolicyAcceptanceDocument>('PolicyAcceptance', PolicyAcceptanceSchema);
