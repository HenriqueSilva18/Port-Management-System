import { Schema, model, Document, Types } from 'mongoose';

/**
 * Incident Note subdocument interface
 */
export interface IIncidentNoteDocument {
  text: string;
  addedAt: Date;
  addedBy: string;
}

/**
 * Incident document interface
 */
export interface IIncidentDocument extends Omit<Document, '_id'> {
  _id: string;
  vesselVisitExecutionId: string;
  incidentTypeId: string;
  occurredAt: Date;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  description: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
  notes: IIncidentNoteDocument[];
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Incident Note subdocument schema
 */
const IncidentNoteSchema = new Schema<IIncidentNoteDocument>(
  {
    text: { type: String, required: true, maxlength: 1000 },
    addedAt: { type: Date, default: Date.now },
    addedBy: { type: String, required: true },
  },
  { _id: false }
);

/**
 * Incident schema
 */
const IncidentSchema = new Schema<IIncidentDocument>(
  {
    _id: { type: String, required: true },
    vesselVisitExecutionId: {
      type: String,
      required: true,
      ref: 'VesselVisitExecution',
      index: true,
    },
    incidentTypeId: {
      type: String,
      required: true,
      ref: 'IncidentType',
      index: true,
    },
    occurredAt: { type: Date, required: true, index: true },
    severity: {
      type: String,
      enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
      required: true,
      index: true,
    },
    description: { type: String, required: true, maxlength: 1000 },
    status: {
      type: String,
      enum: ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'],
      default: 'OPEN',
      index: true,
    },
    notes: {
      type: [IncidentNoteSchema],
      default: [],
    },
  },
  {
    collection: 'incidents',
    timestamps: true,
  }
);

// Indexes for performance
// IncidentSchema.index({ vesselVisitExecutionId: 1 }); // Removed duplicate index
// IncidentSchema.index({ incidentTypeId: 1 }); // Removed duplicate index
IncidentSchema.index({ occurredAt: -1 });
// IncidentSchema.index({ severity: 1 }); // Removed duplicate index
// IncidentSchema.index({ status: 1 }); // Removed duplicate index
IncidentSchema.index({ createdAt: -1 });

// Compound indexes for common queries
IncidentSchema.index({ vesselVisitExecutionId: 1, status: 1 });
IncidentSchema.index({ incidentTypeId: 1, occurredAt: -1 });
IncidentSchema.index({ severity: 1, status: 1 });

// Export model
export const IncidentModel = model<IIncidentDocument>('Incident', IncidentSchema);
