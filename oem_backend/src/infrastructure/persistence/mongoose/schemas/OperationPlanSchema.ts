import { Schema, model, Document, Types } from 'mongoose';

/**
 * Planned Operation subdocument interface
 */
export interface IPlannedOperationDocument {
  operationId: string;
  cargoType: string;
  quantity: number;
  estimatedDuration: number;
  assignedResources: string[];
  scheduledStart: Date;
  scheduledEnd: Date;
}

/**
 * Plan Metadata interface
 */
export interface IPlanMetadata {
  creationDate: Date;
  author: string;
  authorId: string;
  algorithmUsed: string;
}

/**
 * Operation Plan document interface
 */
export interface IOperationPlanDocument extends Omit<Document, '_id'> {
  _id: string;
  targetDate: Date;
  vesselVisitId: string;
  vvnCount: number;
  vvnSummaries: Array<{
    vvnId: string;
    vesselId: string;
    vesselName: string;
    estimatedArrival: Date;
    estimatedDeparture: Date;
    berthId: string;
  }>;
  plannedOperations: IPlannedOperationDocument[];
  metadata: IPlanMetadata;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Planned Operation subdocument schema
 */
const PlannedOperationSchema = new Schema<IPlannedOperationDocument>(
  {
    operationId: { type: String, required: true },
    cargoType: { type: String, required: true },
    quantity: { type: Number, required: true, min: 0 },
    estimatedDuration: { type: Number, required: true, min: 0 },
    assignedResources: [{ type: String }],
    scheduledStart: { type: Date, required: true },
    scheduledEnd: { type: Date, required: true },
  },
  { _id: false }
);

/**
 * Operation Plan schema
 */
const OperationPlanSchema = new Schema<IOperationPlanDocument>(
  {
    _id: { type: String, required: true },
    targetDate: { type: Date, required: true, index: true },
    vesselVisitId: { type: String, required: true, index: true },
    vvnCount: { type: Number, required: true, default: 0 },
    vvnSummaries: [{
      vvnId: { type: String, required: true },
      vesselId: { type: String, required: true },
      vesselName: { type: String, required: true },
      estimatedArrival: { type: Date, required: true },
      estimatedDeparture: { type: Date, required: true },
      berthId: { type: String, required: true }
    }],
    plannedOperations: {
      type: [PlannedOperationSchema],
      required: true,
      validate: {
        validator: (v: IPlannedOperationDocument[]) => v && v.length > 0,
        message: 'At least one planned operation is required',
      },
    },
    metadata: {
      creationDate: { type: Date, required: true },
      author: { type: String, required: true },
      authorId: { type: String, required: true },
      algorithmUsed: { type: String, required: true },
    }
  },
  {
    collection: 'operation_plans',
    timestamps: true,
  }
);

// Indexes for performance
// OperationPlanSchema.index({ vesselVisitId: 1 }); // Removed duplicate index
OperationPlanSchema.index({ createdAt: -1 });
OperationPlanSchema.index({ updatedAt: -1 });

// Indexes for search functionality (Task 4: operation-plan-search)
// Single field indexes
OperationPlanSchema.index({ 'vvnSummaries.vesselId': 1 });
OperationPlanSchema.index({ 'vvnSummaries.vesselName': 1 });
OperationPlanSchema.index({ 'vvnSummaries.berthId': 1 });
OperationPlanSchema.index({ 'plannedOperations.scheduledStart': 1 });

// Compound indexes for common query patterns
OperationPlanSchema.index({ targetDate: 1, 'vvnSummaries.vesselId': 1 });
OperationPlanSchema.index({ targetDate: 1, 'vvnSummaries.berthId': 1 });

// Export model
export const OperationPlanModel = model<IOperationPlanDocument>(
  'OperationPlan',
  OperationPlanSchema
);
