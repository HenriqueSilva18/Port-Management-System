import { Schema, model, Document, Types } from 'mongoose';

/**
 * Executed Operation subdocument interface
 */
export interface IExecutedOperationDocument {
  operationId: string;
  cargoType: string;
  quantity: number;
  actualDuration: number;
  resourcesUsed: string[];
  actualStart: Date;
  actualEnd: Date;
  status?: 'STARTED' | 'COMPLETED' | 'DELAYED' | 'CANCELLED';
  plannedOperationSequence?: number;
  operationType?: 'LOADING' | 'UNLOADING';
}

/**
 * Vessel Visit Execution document interface
 */
export interface IVesselVisitExecutionDocument extends Omit<Document, '_id'> {
  _id: string;
  vesselId: string;
  notificationId?: string;
  operationPlanId?: string;
  actualArrival: Date;
  actualDeparture?: Date;
  actualUnberth?: Date;
  actualDockId?: string;
  executedOperations: IExecutedOperationDocument[];
  status: 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  author: string;
  createdAt: Date;
  updatedAt: Date;
  // Delay fields
  arrivalDelay?: number | null;
  departureDelay?: number | null;
  totalDelay?: number | null;
  expectedArrival?: Date | null;
  expectedDeparture?: Date | null;
}

/**
 * Executed Operation subdocument schema
 */
const ExecutedOperationSchema = new Schema<IExecutedOperationDocument>(
  {
    operationId: { type: String, required: true },
    cargoType: { type: String, required: true },
    quantity: { type: Number, required: true, min: 0 },
    actualDuration: { type: Number, required: true, min: 0 },
    resourcesUsed: [{ type: String }],
    actualStart: { type: Date, required: true },
    actualEnd: { type: Date, required: true },
    status: {
      type: String,
      enum: ['STARTED', 'COMPLETED', 'DELAYED', 'CANCELLED'],
      default: 'STARTED'
    },
    plannedOperationSequence: { type: Number },
    operationType: { type: String, enum: ['LOADING', 'UNLOADING'] }
  },
  { _id: false }
);

/**
 * Vessel Visit Execution schema
 */
const VesselVisitExecutionSchema = new Schema<IVesselVisitExecutionDocument>(
  {
    _id: { type: String, required: true },
    vesselId: { type: String, required: true, index: true },
    notificationId: { type: String, index: true },
    operationPlanId: { type: String, ref: 'OperationPlan', index: true },
    actualArrival: { type: Date, required: true, index: true },
    actualDeparture: { type: Date },
    actualUnberth: { type: Date },
    actualDockId: { type: String, index: true },
    executedOperations: {
      type: [ExecutedOperationSchema],
      default: [],
    },
    status: {
      type: String,
      enum: ['IN_PROGRESS', 'COMPLETED', 'CANCELLED'],
      default: 'IN_PROGRESS',
      index: true,
    },
    author: { type: String, required: true },
    // Delay fields
    arrivalDelay: { type: Number, default: null },
    departureDelay: { type: Number, default: null },
    totalDelay: { type: Number, default: null },
    expectedArrival: { type: Date, default: null },
    expectedDeparture: { type: Date, default: null },
  },
  {
    collection: 'vessel_visit_executions',
    timestamps: true,
  }
);

// Indexes for performance
// VesselVisitExecutionSchema.index({ vesselId: 1 }); // Removed duplicate index
// VesselVisitExecutionSchema.index({ operationPlanId: 1 }); // Removed duplicate index
VesselVisitExecutionSchema.index({ actualArrival: -1 });
// VesselVisitExecutionSchema.index({ status: 1 }); // Removed duplicate index
VesselVisitExecutionSchema.index({ createdAt: -1 });

// Compound indexes for common queries
VesselVisitExecutionSchema.index({ vesselId: 1, status: 1 });
VesselVisitExecutionSchema.index({ vesselId: 1, actualArrival: -1 });

// Export model
export const VesselVisitExecutionModel = model<IVesselVisitExecutionDocument>(
  'VesselVisitExecution',
  VesselVisitExecutionSchema
);
