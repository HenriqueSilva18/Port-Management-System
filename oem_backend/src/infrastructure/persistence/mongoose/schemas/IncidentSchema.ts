import { Schema, model, Document } from 'mongoose';

/**
 * VVE Association Type enum values
 */
export const VVE_ASSOCIATION_TYPES = ['ALL_ACTIVE', 'SPECIFIC', 'UPCOMING'] as const;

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
  incidentTypeId: string;
  startTime: Date;
  endTime: Date | null;
  durationMinutes: number | null;
  severity: 'MINOR' | 'MAJOR' | 'CRITICAL';
  description: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
  affectedVveIds: string[];
  vveAssociationType: 'ALL_ACTIVE' | 'SPECIFIC' | 'UPCOMING';
  createdBy: string;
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
    incidentTypeId: {
      type: String,
      required: true,
      ref: 'IncidentType',
      index: true,
    },
    startTime: { type: Date, required: true, index: true },
    endTime: { type: Date, default: null, index: true },
    durationMinutes: { type: Number, default: null },
    severity: {
      type: String,
      enum: ['MINOR', 'MAJOR', 'CRITICAL'],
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
    affectedVveIds: {
      type: [String],
      default: [],
      index: true,
    },
    vveAssociationType: {
      type: String,
      enum: VVE_ASSOCIATION_TYPES,
      default: 'SPECIFIC',
      required: true,
    },
    createdBy: {
      type: String,
      required: true,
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
IncidentSchema.index({ startTime: -1 });
IncidentSchema.index({ createdAt: -1 });

// Compound indexes for common queries
IncidentSchema.index({ status: 1, endTime: 1 }); // Active incidents query
IncidentSchema.index({ incidentTypeId: 1, startTime: -1 });
IncidentSchema.index({ severity: 1, status: 1 });
IncidentSchema.index({ vveAssociationType: 1, status: 1 });
IncidentSchema.index({ affectedVveIds: 1 }); // For looking up incidents by VVE

// Export model
export const IncidentModel = model<IIncidentDocument>('Incident', IncidentSchema);
