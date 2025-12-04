import { Schema, model, Document, Types } from 'mongoose';

/**
 * Incident Type document interface
 */
export interface IIncidentTypeDocument extends Omit<Document, '_id'> {
  _id: string;
  name: string;
  description?: string;
  category: 'OPERATIONAL' | 'SAFETY' | 'EQUIPMENT' | 'WEATHER' | 'OTHER';
  createdAt: Date;
}

/**
 * Incident Type schema
 */
const IncidentTypeSchema = new Schema<IIncidentTypeDocument>(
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
    category: {
      type: String,
      required: true,
      enum: ['OPERATIONAL', 'SAFETY', 'EQUIPMENT', 'WEATHER', 'OTHER'],
      index: true,
    },
  },
  {
    collection: 'incident_types',
    timestamps: { createdAt: true, updatedAt: false },
  }
);

// Indexes for performance
// IncidentTypeSchema.index({ name: 1 }); // Removed duplicate index
// IncidentTypeSchema.index({ category: 1 }); // Removed duplicate index

// Export model
export const IncidentTypeModel = model<IIncidentTypeDocument>(
  'IncidentType',
  IncidentTypeSchema
);
