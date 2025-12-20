import mongoose, { Schema, Document } from 'mongoose';
import { AuditLog, AuditEventType } from '../../../../domain/entities/AuditLog';

/**
 * Mongoose Document interface for AuditLog
 */
export interface AuditLogDocument extends Omit<AuditLog, 'id'>, Document {
  _id: mongoose.Types.ObjectId;
}

/**
 * Audit Log Schema
 * 
 * Stores all access attempts and system actions for security monitoring and compliance.
 * Retention: 365 days (configurable)
 */
const AuditLogSchema = new Schema<AuditLogDocument>(
  {
    timestamp: {
      type: Date,
      required: true,
      default: Date.now,
      index: true,
    },
    eventType: {
      type: String,
      required: true,
      enum: Object.values(AuditEventType),
      index: true,
    },
    userId: {
      type: String,
      index: true,
    },
    username: {
      type: String,
    },
    role: {
      type: String,
    },
    action: {
      type: String,
      required: true,
    },
    resourceType: {
      type: String,
      index: true,
    },
    resourceId: {
      type: String,
      index: true,
    },
    result: {
      type: String,
      required: true,
      enum: ['success', 'failure'],
      index: true,
    },
    failureReason: {
      type: String,
    },
    ipAddress: {
      type: String,
    },
    userAgent: {
      type: String,
    },
    sessionId: {
      type: String,
    },
    requestId: {
      type: String,
    },
    metadata: {
      type: Schema.Types.Mixed,
    },
    createdAt: {
      type: Date,
      default: Date.now,
      expires: 31536000, // 365 days in seconds (TTL index)
    },
  },
  {
    collection: 'audit_logs',
    timestamps: false, // We manage timestamps manually
  }
);

// Compound indexes for common queries
AuditLogSchema.index({ userId: 1, timestamp: -1 });
AuditLogSchema.index({ eventType: 1, timestamp: -1 });
AuditLogSchema.index({ result: 1, timestamp: -1 });
AuditLogSchema.index({ resourceType: 1, resourceId: 1, timestamp: -1 });

/**
 * Audit Log Model
 */
export const AuditLogModel = mongoose.model<AuditLogDocument>(
  'AuditLog',
  AuditLogSchema
);
