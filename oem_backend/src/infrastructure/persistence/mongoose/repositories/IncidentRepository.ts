import {
  IIncidentRepository,
  IncidentFilters,
  Pagination,
  IncidentStatistics,
} from '../../../../domain/repositories/IIncidentRepository';
import { Incident, IncidentStatus, IncidentNote } from '../../../../domain/entities/Incident';
import { IncidentId } from '../../../../domain/value-objects/IncidentId';
import { VesselVisitExecutionId } from '../../../../domain/value-objects/VesselVisitExecutionId';
import { Severity } from '../../../../domain/value-objects/Severity';
import { DateTimeRange } from '../../../../domain/value-objects/DateTimeRange';
import { IncidentModel, IIncidentDocument } from '../schemas/IncidentSchema';
import { IncidentTypeModel } from '../schemas/IncidentTypeSchema';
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
        vesselVisitExecutionId: savedDoc.vesselVisitExecutionId,
        severity: savedDoc.severity,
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
      const query = this.buildQuery(filters);
      let queryBuilder = IncidentModel.find(query);

      // Apply pagination
      if (pagination) {
        const skip = (pagination.page - 1) * pagination.limit;
        queryBuilder = queryBuilder.skip(skip).limit(pagination.limit);
      }

      // Sort by occurrence date (newest first)
      queryBuilder = queryBuilder.sort({ occurredAt: -1 });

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
      const query = this.buildQuery(filters);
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
   * Get statistics about frequent incidents within a time range
   */
  async findFrequentIncidents(timeRange: DateTimeRange): Promise<IncidentStatistics[]> {
    try {
      const aggregationResult = await IncidentModel.aggregate([
        // Match incidents within time range
        {
          $match: {
            occurredAt: {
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
          [Severity.LOW]: 1,
          [Severity.MEDIUM]: 2,
          [Severity.HIGH]: 3,
          [Severity.CRITICAL]: 4,
        };
        
        const avgSeverityValue =
          result.severities.reduce((sum: number, sev: string) => sum + severityValues[sev as Severity], 0) /
          result.severities.length;
        
        let averageSeverity: string;
        if (avgSeverityValue <= 1.5) averageSeverity = Severity.LOW;
        else if (avgSeverityValue <= 2.5) averageSeverity = Severity.MEDIUM;
        else if (avgSeverityValue <= 3.5) averageSeverity = Severity.HIGH;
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
   */
  private buildQuery(filters?: IncidentFilters): any {
    const query: any = {};

    if (!filters) {
      return query;
    }

    if (filters.vesselVisitExecutionId) {
      query.vesselVisitExecutionId = filters.vesselVisitExecutionId.getValue();
    }

    if (filters.incidentTypeId) {
      query.incidentTypeId = filters.incidentTypeId;
    }

    if (filters.severity) {
      query.severity = filters.severity;
    }

    if (filters.status) {
      query.status = filters.status;
    }

    if (filters.occurredAfter || filters.occurredBefore) {
      query.occurredAt = {};
      if (filters.occurredAfter) {
        query.occurredAt.$gte = filters.occurredAfter;
      }
      if (filters.occurredBefore) {
        query.occurredAt.$lte = filters.occurredBefore;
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
      vesselVisitExecutionId: incident.getVesselVisitExecutionId().getValue(),
      incidentTypeId: incident.getIncidentTypeId(),
      occurredAt: incident.getOccurredAt(),
      severity: incident.getSeverity(),
      description: incident.getDescription(),
      status: incident.getStatus(),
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
      vesselVisitExecutionId: new VesselVisitExecutionId(document.vesselVisitExecutionId),
      incidentTypeId: document.incidentTypeId,
      occurredAt: new Date(document.occurredAt),
      severity: document.severity as Severity,
      description: document.description,
      status: document.status as IncidentStatus,
      notes,
      createdAt: new Date(document.createdAt),
      updatedAt: new Date(document.updatedAt),
    });
  }
}


