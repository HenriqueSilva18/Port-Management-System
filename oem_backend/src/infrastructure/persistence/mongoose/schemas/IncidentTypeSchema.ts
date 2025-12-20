import { Schema, model, Document } from 'mongoose';

/**
 * Incident Type document interface
 * Matches the domain model structure for US 4.1.12
 */
export interface IIncidentTypeDocument extends Omit<Document, '_id'> {
  _id: string;  // T-INC001 format (code)
  name: string;
  description?: string;
  severity: 'MINOR' | 'MAJOR' | 'CRITICAL';
  parentId?: string | null;  // Reference to parent incident type code
  createdAt: Date;
}

/**
 * Incident Type schema
 * Supports hierarchical structure via parentId
 */
const IncidentTypeSchema = new Schema<IIncidentTypeDocument>(
  {
    _id: {
      type: String,
      required: true,
      match: /^T-INC\d{3}$/  // Validates T-INC001 format
    },
    name: {
      type: String,
      required: true,
      unique: true,
      maxlength: 100,
      index: true,
    },
    description: {
      type: String,
      maxlength: 500,
      default: ''
    },
    severity: {
      type: String,
      required: true,
      enum: ['MINOR', 'MAJOR', 'CRITICAL'],
      index: true,
    },
    parentId: {
      type: String,
      ref: 'IncidentType',
      default: null,
      index: true,
      validate: {
        validator: function (value: string | null) {
          // Allow null or valid T-INC format
          if (value === null || value === undefined) return true;
          return /^T-INC\d{3}$/.test(value);
        },
        message: 'Parent ID must be in T-INC001 format'
      }
    },
  },
  {
    collection: 'incident_types',
    timestamps: { createdAt: true, updatedAt: false },
  }
);

// Compound index for hierarchy queries
IncidentTypeSchema.index({ parentId: 1, severity: 1 });

// Export model
export const IncidentTypeModel = model<IIncidentTypeDocument>(
  'IncidentType',
  IncidentTypeSchema
);
