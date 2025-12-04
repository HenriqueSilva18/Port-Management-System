import { Schema, model, Document, Types } from 'mongoose';

/**
 * Task Category document interface
 */
export interface ITaskCategoryDocument extends Omit<Document, '_id'> {
  _id: string;
  name: string;
  description?: string;
  type: 'INSPECTION' | 'MAINTENANCE' | 'CLEANING' | 'SECURITY' | 'OTHER';
  createdAt: Date;
}

/**
 * Task Category schema
 */
const TaskCategorySchema = new Schema<ITaskCategoryDocument>(
  {
    _id: { type: String, required: true },
    name: {
      type: String,
      required: true,
      unique: true,
      maxlength: 100,
      index: true,
    },
    description: { type: String, maxlength: 500 },
    type: {
      type: String,
      required: true,
      enum: ['INSPECTION', 'MAINTENANCE', 'CLEANING', 'SECURITY', 'OTHER'],
      index: true,
    },
  },
  {
    collection: 'task_categories',
    timestamps: { createdAt: true, updatedAt: false },
  }
);

// Indexes for performance
// TaskCategorySchema.index({ name: 1 }); // Removed duplicate index
// TaskCategorySchema.index({ type: 1 }); // Removed duplicate index

// Export model
export const TaskCategoryModel = model<ITaskCategoryDocument>(
  'TaskCategory',
  TaskCategorySchema
);
