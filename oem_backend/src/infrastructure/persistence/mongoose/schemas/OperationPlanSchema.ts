import { Schema, model, Document } from 'mongoose';

/**
 * Operation subdocument interface
 */
export interface IOperationDocument {
  type: 'LOADING' | 'UNLOADING';
  containerIso: string;
  sequenceNumber: number;
  startTime: Date;
  endTime: Date;
  status: 'TO_START_NO_DELAY' | 'TO_START_DELAYED' | 'STARTED' | 'COMPLETE';
  assignedCrane?: string;
  assignedStaff?: string[];
}

/**
 * Plan Metadata interface
 */
export interface IPlanMetadata {
  creationDate: Date;
  author: string;
  authorId: string;
  authorEmail: string;
  algorithmUsed: string;
}

/**
 * Operation Plan document interface
 */
export interface IOperationPlanDocument extends Omit<Document, '_id'> {
  _id: string;
  notificationId: string;
  operations: IOperationDocument[];
  metadata: IPlanMetadata;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Operation subdocument schema
 */
const OperationSchema = new Schema<IOperationDocument>(
  {
    type: {
      type: String,
      enum: ['LOADING', 'UNLOADING'],
      required: true
    },
    containerIso: {
      type: String,
      required: true
    },
    sequenceNumber: {
      type: Number,
      required: true,
      min: 1
    },
    startTime: {
      type: Date,
      required: true
    },
    endTime: {
      type: Date,
      required: true
    },
    status: {
      type: String,
      enum: ['TO_START_NO_DELAY', 'TO_START_DELAYED', 'STARTED', 'COMPLETE'],
      required: true,
      default: 'TO_START_NO_DELAY'
    },
    assignedCrane: {
      type: String,
      required: false
    },
    assignedStaff: {
      type: [String],
      required: false,
      default: []
    }
  },
  { _id: false }
);

/**
 * Operation Plan schema
 */
const OperationPlanSchema = new Schema<IOperationPlanDocument>(
  {
    _id: { type: String, required: true },
    notificationId: {
      type: String,
      required: true,
      unique: true,
      index: true
    },
    operations: {
      type: [OperationSchema],
      required: true,
      validate: {
        validator: (v: IOperationDocument[]) => v && v.length > 0,
        message: 'At least one operation is required'
      }
    },
    metadata: {
      creationDate: { type: Date, required: true },
      author: { type: String, required: true },
      authorId: { type: String, required: true },
      authorEmail: { type: String, required: false }, // Optional for backward compatibility
      algorithmUsed: { type: String, required: true }
    }
  },
  {
    collection: 'operation_plans',
    timestamps: true
  }
);

// Indexes for performance
OperationPlanSchema.index({ createdAt: -1 });
OperationPlanSchema.index({ updatedAt: -1 });
OperationPlanSchema.index({ 'metadata.creationDate': -1 });
OperationPlanSchema.index({ 'metadata.author': 1 });
OperationPlanSchema.index({ 'operations.status': 1 });
OperationPlanSchema.index({ 'operations.type': 1 });

// Export model
export const OperationPlanModel = model<IOperationPlanDocument>(
  'OperationPlan',
  OperationPlanSchema
);
