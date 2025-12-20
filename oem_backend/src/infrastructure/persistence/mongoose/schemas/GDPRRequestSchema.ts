import mongoose, { Schema, Document } from 'mongoose';
import { GDPRRequestType, GDPRRequestStatus } from '../../../../domain/entities/GDPRRequest';

export interface GDPRRequestDocument extends Document {
    userId: string;
    type: GDPRRequestType;
    data: string;
    status: GDPRRequestStatus;
    createdAt: Date;
    updatedAt: Date;
}

const GDPRRequestSchema: Schema = new Schema(
    {
        userId: { type: String, required: true, index: true },
        type: {
            type: String,
            enum: Object.values(GDPRRequestType),
            required: true
        },
        data: { type: String, required: true },
        status: {
            type: String,
            enum: Object.values(GDPRRequestStatus),
            default: GDPRRequestStatus.PENDING,
            required: true
        }
    },
    {
        timestamps: true,
        versionKey: false,
    }
);

// Add index for userId and createdAt for faster queries
GDPRRequestSchema.index({ userId: 1, createdAt: -1 });

export const GDPRRequestModel = mongoose.model<GDPRRequestDocument>('GDPRRequest', GDPRRequestSchema);
