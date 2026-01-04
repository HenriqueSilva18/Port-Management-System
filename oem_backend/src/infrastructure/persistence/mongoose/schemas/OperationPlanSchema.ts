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
 * Vessel Info subdocument interface (US 4.1.3)
 */
export interface IVesselInfoDocument {
  imo: string;
  name: string;
  assignedDock?: string;
}

/**
 * Operation Plan document interface
 */
export interface IOperationPlanDocument extends Omit<Document, '_id'> {
  _id: string;
  notificationId: string;
  vesselInfo?: IVesselInfoDocument;  // Optional for backward compatibility
  operations: IOperationDocument[];
  delay?: number;  // Delay in minutes for this vessel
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
    vesselInfo: {
      imo: { type: String, required: false, index: true },
      name: { type: String, required: false, index: true },
      assignedDock: { type: String, required: false }
    },
    operations: {
      type: [OperationSchema],
      required: true,
      validate: {
        validator: (v: IOperationDocument[]) => v && v.length > 0,
        message: 'At least one operation is required'
      }
    },
    delay: {
      type: Number,
      required: false,
      default: 0,
      min: 0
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
OperationPlanSchema.index({ 'vesselInfo.name': 'text' }); // Text index for partial match
OperationPlanSchema.index({ 'vesselInfo.imo': 1 }); // Index for exact match

// Export model
export const OperationPlanModel = model<IOperationPlanDocument>(
  'OperationPlan',
  OperationPlanSchema
);
