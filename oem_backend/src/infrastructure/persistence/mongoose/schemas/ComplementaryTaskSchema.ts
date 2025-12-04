import { Schema, model, Document, Types } from 'mongoose';

/**
 * Complementary Task document interface
 */
export interface IComplementaryTaskDocument extends Omit<Document, '_id'> {
  _id: string;
  vesselVisitExecutionId: string;
  categoryId: string;
  description: string;
  duration: number;
  resourcesUsed: string[];
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  observations?: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Complementary Task schema
 */
const ComplementaryTaskSchema = new Schema<IComplementaryTaskDocument>(
  {
    _id: { type: String, required: true },
    vesselVisitExecutionId: {
      type: String,
      required: true,
      ref: 'VesselVisitExecution',
      index: true,
    },
    categoryId: {
      type: String,
      required: true,
      ref: 'TaskCategory',
      index: true,
    },
    description: { type: String, required: true, maxlength: 500 },
    duration: { type: Number, required: true, min: 0 },
    resourcesUsed: [{ type: String }],
    status: {
      type: String,
      enum: ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'],
      default: 'PENDING',
      index: true,
    },
    observations: { type: String, maxlength: 1000 },
  },
  {
    collection: 'complementary_tasks',
    timestamps: true,
  }
);

// Indexes for performance
ComplementaryTaskSchema.index({ vesselVisitExecutionId: 1 });
ComplementaryTaskSchema.index({ categoryId: 1 });
ComplementaryTaskSchema.index({ status: 1 });
ComplementaryTaskSchema.index({ createdAt: -1 });

// Compound indexes for common queries
ComplementaryTaskSchema.index({ vesselVisitExecutionId: 1, status: 1 });
ComplementaryTaskSchema.index({ categoryId: 1, status: 1 });
ComplementaryTaskSchema.index({ categoryId: 1, createdAt: -1 });

// Export model
export const ComplementaryTaskModel = model<IComplementaryTaskDocument>(
  'ComplementaryTask',
  ComplementaryTaskSchema
);
