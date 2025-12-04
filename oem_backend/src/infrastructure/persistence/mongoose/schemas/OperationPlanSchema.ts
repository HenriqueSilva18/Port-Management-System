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
 * Operation Plan document interface
 */
export interface IOperationPlanDocument extends Omit<Document, '_id'> {
  _id: string;
  vesselVisitId: string;
  plannedOperations: IPlannedOperationDocument[];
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
    vesselVisitId: { type: String, required: true, index: true },
    plannedOperations: {
      type: [PlannedOperationSchema],
      required: true,
      validate: {
        validator: (v: IPlannedOperationDocument[]) => v && v.length > 0,
        message: 'At least one planned operation is required',
      },
    },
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

// Export model
export const OperationPlanModel = model<IOperationPlanDocument>(
  'OperationPlan',
  OperationPlanSchema
);
