import { Schema, model, Document } from 'mongoose';

/**
 * Privacy Policy document interface
 */
export interface IPrivacyPolicyDocument extends Omit<Document, '_id'> {
    _id: string;
    version: string;
    title: string;
    content: string;
    effectiveDate: Date;
    createdAt: Date;
    createdBy: string;
    isActive: boolean;
    previousVersionId: string | null;
}

/**
 * Privacy Policy schema
 */
const PrivacyPolicySchema = new Schema<IPrivacyPolicyDocument>(
    {
        _id: { type: String, required: true },
        version: { type: String, required: true, maxlength: 50 },
        title: { type: String, required: true, maxlength: 500 },
        content: { type: String, required: true },
        effectiveDate: { type: Date, required: true },
        createdBy: { type: String, required: true },
        isActive: { type: Boolean, default: false, index: true },
        previousVersionId: { type: String, default: null, ref: 'PrivacyPolicy' }
    },
    {
        collection: 'privacyPolicies',
        timestamps: true
    }
);

// Indexes for performance
PrivacyPolicySchema.index({ createdAt: -1 });
PrivacyPolicySchema.index({ effectiveDate: -1 });

// Export model
export const PrivacyPolicyModel = model<IPrivacyPolicyDocument>('PrivacyPolicy', PrivacyPolicySchema);
