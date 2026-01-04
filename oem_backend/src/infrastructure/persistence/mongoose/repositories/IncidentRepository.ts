import {
  IIncidentRepository,
  IncidentFilters,
  Pagination,
  IncidentStatistics,
} from '../../../../domain/repositories/IIncidentRepository';
import { Incident, IncidentStatus, IncidentNote, VveAssociationType } from '../../../../domain/entities/Incident';
import { IncidentId } from '../../../../domain/value-objects/IncidentId';
import { Severity } from '../../../../domain/value-objects/Severity';
import { DateTimeRange } from '../../../../domain/value-objects/DateTimeRange';
import { IncidentModel, IIncidentDocument } from '../schemas/IncidentSchema';
import { IncidentTypeModel } from '../schemas/IncidentTypeSchema';
import { VesselVisitExecutionModel } from '../schemas/VesselVisitExecutionSchema';
import logger from '../../../../shared/logger/logger';
import { NotFoundError } from '../../../../shared/errors';

/**
 * MongoDB implementation of Incident Repository
 * Converts between domain entities and Mongoose documents
 */
export class IncidentRepository implements IIncidentRepository {
  /**
   * Save a new incident
   */
  async save(incident: Incident): Promise<Incident> {
    try {
      const document = this.toDocument(incident);
      const savedDoc = await IncidentModel.create(document);

      logger.info('Incident saved', {
        id: savedDoc._id,
        severity: savedDoc.severity,
        affectedVveIds: savedDoc.affectedVveIds,
      });

      return this.toDomain(savedDoc);
    } catch (error) {
      logger.error('Error saving incident', error instanceof Error ? error : undefined);
      throw error;
    }
  }

  /**
   * Find incident by ID
   */
  async findById(id: IncidentId): Promise<Incident | null> {
    try {
      const document = await IncidentModel.findById(id.getValue()).exec();

      if (!document) {
        logger.debug('Incident not found', { id: id.getValue() });
        return null;
      }

      return this.toDomain(document);
    } catch (error) {
      logger.error('Error finding incident by ID', error instanceof Error ? error : undefined, { id: id.getValue() });
      throw error;
    }
  }

  /**
   * Find all incidents with optional filters and pagination
   */
  async findAll(
    filters?: IncidentFilters,
    pagination?: Pagination
  ): Promise<Incident[]> {
    try {
      // If filtering by vesselImo, first find VVE IDs for that vessel
      let vveIdsForVessel: string[] | undefined;
      if (filters?.vesselImo) {
        const vves = await VesselVisitExecutionModel.find({ vesselId: filters.vesselImo }).select('_id').exec();
        vveIdsForVessel = vves.map(vve => vve._id.toString());
        
        // If no VVEs found for this vessel, return empty array
        if (vveIdsForVessel.length === 0) {
          logger.debug('No VVEs found for vessel', { vesselImo: filters.vesselImo });
          return [];
        }
      }

      const query = this.buildQuery(filters, vveIdsForVessel);
      let queryBuilder = IncidentModel.find(query);

      // Apply pagination
      if (pagination) {
        const skip = (pagination.page - 1) * pagination.limit;
        queryBuilder = queryBuilder.skip(skip).limit(pagination.limit);
      }

      // Sort by start time (newest first)
      queryBuilder = queryBuilder.sort({ startTime: -1 });

      const documents = await queryBuilder.exec();

      logger.debug('Incidents found', {
        count: documents.length,
        filters,
        pagination,
      });

      return documents.map((doc) => this.toDomain(doc));
    } catch (error) {
      logger.error('Error finding incidents', error instanceof Error ? error : undefined);
      throw error;
    }
  }

  /**
   * Find all active incidents (no end time set)
   */
  async findActive(): Promise<Incident[]> {
    try {
      const documents = await IncidentModel.find({ endTime: null })
        .sort({ startTime: -1 })
        .exec();

      logger.debug('Active incidents found', { count: documents.length });

      return documents.map((doc) => this.toDomain(doc));
    } catch (error) {
      logger.error('Error finding active incidents', error instanceof Error ? error : undefined);
      throw error;
    }
  }

  /**
   * Update an existing incident
   */
  async update(incident: Incident): Promise<Incident> {
    try {
      const document = this.toDocument(incident);
      const updatedDoc = await IncidentModel.findByIdAndUpdate(
        incident.getId().getValue(),
        document,
        { new: true, runValidators: true }
      ).exec();

      if (!updatedDoc) {
        throw new NotFoundError('Incident', incident.getId().getValue());
      }

      logger.info('Incident updated', {
        id: updatedDoc._id,
      });

      return this.toDomain(updatedDoc);
    } catch (error) {
      logger.error('Error updating incident', error instanceof Error ? error : undefined, { id: incident.getId().getValue() });
      throw error;
    }
  }

  /**
   * Count total incidents matching filters
   */
  async count(filters?: IncidentFilters): Promise<number> {
    try {
      // If filtering by vesselImo, first find VVE IDs for that vessel
      let vveIdsForVessel: string[] | undefined;
      if (filters?.vesselImo) {
        const vves = await VesselVisitExecutionModel.find({ vesselId: filters.vesselImo }).select('_id').exec();
        vveIdsForVessel = vves.map(vve => vve._id.toString());
        
        // If no VVEs found for this vessel, return 0
        if (vveIdsForVessel.length === 0) {
          return 0;
        }
      }

      const query = this.buildQuery(filters, vveIdsForVessel);
      const count = await IncidentModel.countDocuments(query).exec();

      logger.debug('Incidents counted', {
        count,
        filters,
      });

      return count;
    } catch (error) {
      logger.error('Error counting incidents', error instanceof Error ? error : undefined);
      throw error;
    }
  }

  /**
   * Delete an incident by ID
   */
  async delete(id: IncidentId): Promise<void> {
    try {
      const result = await IncidentModel.findByIdAndDelete(id.getValue()).exec();

      if (!result) {
        throw new NotFoundError('Incident', id.getValue());
      }

      logger.info('Incident deleted', { id: id.getValue() });
    } catch (error) {
      logger.error('Error deleting incident', error instanceof Error ? error : undefined, { id: id.getValue() });
      throw error;
    }
  }

  /**
   * Find the maximum incident ID in the database
   */
  async findMaxId(): Promise<string | null> {
    try {
      const result = await IncidentModel.findOne()
        .sort({ _id: -1 })
        .select('_id')
        .exec();

      if (!result) {
        return null;
      }

      return result._id.toString();
    } catch (error) {
      logger.error('Error finding max incident ID', error instanceof Error ? error : undefined);
      throw error;
    }
  }

  /**
   * Get statistics about frequent incidents within a time range
   */
  async findFrequentIncidents(timeRange: DateTimeRange): Promise<IncidentStatistics[]> {
    try {
      const aggregationResult = await IncidentModel.aggregate([
        // Match incidents within time range
        {
          $match: {
            startTime: {
              $gte: timeRange.getStart(),
              $lte: timeRange.getEnd(),
            },
          },
        },
        // Group by incident type
        {
          $group: {
            _id: '$incidentTypeId',
            count: { $sum: 1 },
            severities: { $push: '$severity' },
          },
        },
        // Sort by count (most frequent first)
        {
          $sort: { count: -1 },
        },
      ]).exec();

      // Fetch incident type names
      const statistics: IncidentStatistics[] = [];
      for (const result of aggregationResult) {
        const incidentType = await IncidentTypeModel.findById(result._id).exec();

        // Calculate average severity
        const severityValues = {
          [Severity.MINOR]: 1,
          [Severity.MAJOR]: 2,
          [Severity.CRITICAL]: 3,
        };

        const avgSeverityValue =
          result.severities.reduce((sum: number, sev: string) => sum + (severityValues[sev as Severity] || 1), 0) /
          result.severities.length;

        let averageSeverity: string;
        if (avgSeverityValue <= 1.5) averageSeverity = Severity.MINOR;
        else if (avgSeverityValue <= 2.5) averageSeverity = Severity.MAJOR;
        else averageSeverity = Severity.CRITICAL;

        statistics.push({
          incidentTypeId: result._id,
          incidentTypeName: incidentType?.name || 'Unknown',
          count: result.count,
          averageSeverity,
        });
      }

      logger.debug('Frequent incidents statistics calculated', {
        timeRange: {
          start: timeRange.getStart(),
          end: timeRange.getEnd(),
        },
        resultCount: statistics.length,
      });

      return statistics;
    } catch (error) {
      logger.error('Error finding frequent incidents', error instanceof Error ? error : undefined);
      throw error;
    }
  }

  /**
   * Build MongoDB query from filters
   * @param filters - The incident filters
   * @param vveIdsForVessel - Optional array of VVE IDs to filter by (used when filtering by vesselImo)
   */
  private buildQuery(filters?: IncidentFilters, vveIdsForVessel?: string[]): any {
    const query: any = {};

    if (!filters && !vveIdsForVessel) {
      return query;
    }

    // Filter by VVE IDs from vessel IMO search
    if (vveIdsForVessel && vveIdsForVessel.length > 0) {
      query.affectedVveIds = { $in: vveIdsForVessel };
    }

    if (!filters) {
      return query;
    }

    // Filter by VVE ID (in affectedVveIds array)
    if (filters.vveId) {
      query.affectedVveIds = filters.vveId;
    }

    if (filters.incidentTypeId) {
      query.incidentTypeId = filters.incidentTypeId;
    }

    // Filter by description (partial match, case-insensitive)
    if (filters.description) {
      query.description = { $regex: filters.description, $options: 'i' };
    }

    if (filters.severity) {
      query.severity = filters.severity;
    }

    if (filters.status) {
      query.status = filters.status;
    }

    // Filter by active status (no end time)
    if (filters.isActive !== undefined) {
      query.endTime = filters.isActive ? null : { $ne: null };
    }

    if (filters.startTimeAfter || filters.startTimeBefore) {
      query.startTime = {};
      if (filters.startTimeAfter) {
        query.startTime.$gte = filters.startTimeAfter;
      }
      if (filters.startTimeBefore) {
        query.startTime.$lte = filters.startTimeBefore;
      }
    }

    return query;
  }

  /**
   * Convert domain entity to Mongoose document
   */
  private toDocument(incident: Incident): Partial<IIncidentDocument> {
    return {
      _id: incident.getId().getValue(),
      incidentTypeId: incident.getIncidentTypeId(),
      startTime: incident.getStartTime(),
      endTime: incident.getEndTime(),
      durationMinutes: incident.getDurationMinutes(),
      severity: incident.getSeverity(),
      description: incident.getDescription(),
      status: incident.getStatus(),
      affectedVveIds: incident.getAffectedVveIds(),
      vveAssociationType: incident.getVveAssociationType(),
      createdBy: incident.getCreatedBy(),
      notes: incident.getNotes().map((note) => ({
        text: note.text,
        addedAt: note.addedAt,
        addedBy: note.addedBy,
      })),
      createdAt: incident.getCreatedAt(),
      updatedAt: incident.getUpdatedAt(),
    };
  }

  /**
   * Convert Mongoose document to domain entity
   */
  private toDomain(document: IIncidentDocument): Incident {
    const notes: IncidentNote[] = document.notes.map((note) => ({
      text: note.text,
      addedAt: new Date(note.addedAt),
      addedBy: note.addedBy,
    }));

    return new Incident({
      id: new IncidentId(document._id.toString()),
      incidentTypeId: document.incidentTypeId,
      startTime: new Date(document.startTime),
      endTime: document.endTime ? new Date(document.endTime) : null,
      durationMinutes: document.durationMinutes,
      severity: document.severity as Severity,
      description: document.description,
      status: document.status as IncidentStatus,
      affectedVveIds: document.affectedVveIds,
      vveAssociationType: document.vveAssociationType as VveAssociationType,
      createdBy: document.createdBy,
      notes,
      createdAt: new Date(document.createdAt),
      updatedAt: new Date(document.updatedAt),
    });
  }
}
