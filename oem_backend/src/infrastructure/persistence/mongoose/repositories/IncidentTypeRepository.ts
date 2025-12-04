import { IncidentTypeModel, IIncidentTypeDocument } from '../schemas/IncidentTypeSchema';
import logger from '../../../../shared/logger/logger';
import { NotFoundError } from '../../../../shared/errors';

/**
 * Incident Type data structure
 */
export interface IncidentType {
  id: string;
  name: string;
  description?: string;
  category: 'OPERATIONAL' | 'SAFETY' | 'EQUIPMENT' | 'WEATHER' | 'OTHER';
  createdAt: Date;
}

/**
 * Filters for querying incident types
 */
export interface IncidentTypeFilters {
  category?: string;
  name?: string;
}

/**
 * MongoDB implementation of Incident Type Repository
 */
export class IncidentTypeRepository {
  /**
   * Save a new incident type
   */
  async save(incidentType: IncidentType): Promise<IncidentType> {
    try {
      const document = {
        _id: incidentType.id,
        name: incidentType.name,
        description: incidentType.description,
        category: incidentType.category,
        createdAt: incidentType.createdAt,
      };

      const savedDoc = await IncidentTypeModel.create(document);

      logger.info('Incident type saved', {
        id: savedDoc._id,
        name: savedDoc.name,
        category: savedDoc.category,
      });

      return this.toDomain(savedDoc);
    } catch (error) {
      logger.error('Error saving incident type', error instanceof Error ? error : undefined);
      throw error;
    }
  }

  /**
   * Find incident type by ID
   */
  async findById(id: string): Promise<IncidentType | null> {
    try {
      const document = await IncidentTypeModel.findById(id).exec();

      if (!document) {
        logger.debug('Incident type not found', { id });
        return null;
      }

      return this.toDomain(document);
    } catch (error) {
      logger.error('Error finding incident type by ID', error instanceof Error ? error : undefined, {
        id,
      });
      throw error;
    }
  }

  /**
   * Find all incident types with optional filters
   */
  async findAll(filters?: IncidentTypeFilters): Promise<IncidentType[]> {
    try {
      const query = this.buildQuery(filters);
      const documents = await IncidentTypeModel.find(query).sort({ name: 1 }).exec();

      logger.debug('Incident types found', {
        count: documents.length,
        filters,
      });

      return documents.map((doc) => this.toDomain(doc));
    } catch (error) {
      logger.error('Error finding incident types', error instanceof Error ? error : undefined);
      throw error;
    }
  }

  /**
   * Update an existing incident type
   */
  async update(incidentType: IncidentType): Promise<IncidentType> {
    try {
      const document = {
        name: incidentType.name,
        description: incidentType.description,
        category: incidentType.category,
      };

      const updatedDoc = await IncidentTypeModel.findByIdAndUpdate(
        incidentType.id,
        document,
        { new: true, runValidators: true }
      ).exec();

      if (!updatedDoc) {
        throw new NotFoundError('IncidentType', incidentType.id);
      }

      logger.info('Incident type updated', {
        id: updatedDoc._id,
      });

      return this.toDomain(updatedDoc);
    } catch (error) {
      logger.error('Error updating incident type', error instanceof Error ? error : undefined, { id: incidentType.id });
      throw error;
    }
  }

  /**
   * Delete an incident type
   */
  async delete(id: string): Promise<void> {
    try {
      const result = await IncidentTypeModel.findByIdAndDelete(id).exec();

      if (!result) {
        throw new NotFoundError('IncidentType', id);
      }

      logger.info('Incident type deleted', { id });
    } catch (error) {
      logger.error('Error deleting incident type', error instanceof Error ? error : undefined, {
        id,
      });
      throw error;
    }
  }

  /**
   * Count total incident types matching filters
   */
  async count(filters?: IncidentTypeFilters): Promise<number> {
    try {
      const query = this.buildQuery(filters);
      const count = await IncidentTypeModel.countDocuments(query).exec();

      logger.debug('Incident types counted', {
        count,
        filters,
      });

      return count;
    } catch (error) {
      logger.error('Error counting incident types', error instanceof Error ? error : undefined);
      throw error;
    }
  }

  /**
   * Build MongoDB query from filters
   */
  private buildQuery(filters?: IncidentTypeFilters): any {
    const query: any = {};

    if (!filters) {
      return query;
    }

    if (filters.category) {
      query.category = filters.category;
    }

    if (filters.name) {
      query.name = { $regex: filters.name, $options: 'i' }; // Case-insensitive search
    }

    return query;
  }

  /**
   * Convert Mongoose document to domain object
   */
  private toDomain(document: IIncidentTypeDocument): IncidentType {
    return {
      id: document._id.toString(),
      name: document.name,
      description: document.description,
      category: document.category,
      createdAt: new Date(document.createdAt),
    };
  }
}

