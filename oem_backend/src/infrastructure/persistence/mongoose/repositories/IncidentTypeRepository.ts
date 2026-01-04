import { IncidentTypeModel, IIncidentTypeDocument } from '../schemas/IncidentTypeSchema';
import { IncidentType } from '../../../../domain/entities/IncidentType';
import {
  IIncidentTypeRepository,
  IncidentTypeFilters,
  IncidentTypePagination,
  PaginatedIncidentTypes
} from '../../../../domain/repositories/IIncidentTypeRepository';
import { IncidentTypeSeverity } from '../../../../domain/value-objects/IncidentTypeSeverity';
import logger from '../../../../shared/logger/logger';
import { NotFoundError } from '../../../../shared/errors';

/**
 * MongoDB implementation of Incident Type Repository
 * Implements IIncidentTypeRepository interface
 */
export class IncidentTypeRepository implements IIncidentTypeRepository {
  /**
   * Save a new incident type
   */
  async save(incidentType: IncidentType): Promise<IncidentType> {
    try {
      const document = {
        _id: incidentType.getCode(),
        name: incidentType.getName(),
        description: incidentType.getDescription(),
        severity: incidentType.getSeverity(),
        parentId: incidentType.getParentId(),
      };

      const savedDoc = await IncidentTypeModel.create(document);

      logger.info('Incident type saved', {
        code: savedDoc._id,
        name: savedDoc.name,
        severity: savedDoc.severity,
        parentId: savedDoc.parentId,
      });

      return this.toDomain(savedDoc);
    } catch (error) {
      logger.error('Error saving incident type', error instanceof Error ? error : undefined);
      throw error;
    }
  }

  /**
   * Find incident type by code
   */
  async findByCode(code: string): Promise<IncidentType | null> {
    try {
      const document = await IncidentTypeModel.findById(code).exec();

      if (!document) {
        logger.debug('Incident type not found', { code });
        return null;
      }

      return this.toDomain(document);
    } catch (error) {
      logger.error('Error finding incident type by code', error instanceof Error ? error : undefined, {
        code,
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
   * Find all incident types with pagination
   */
  async findAllPaginated(
    filters?: IncidentTypeFilters,
    pagination?: IncidentTypePagination
  ): Promise<PaginatedIncidentTypes> {
    try {
      const query = this.buildQuery(filters);
      const page = pagination?.page || 1;
      const limit = pagination?.limit || 20;
      const skip = (page - 1) * limit;

      const [documents, total] = await Promise.all([
        IncidentTypeModel.find(query)
          .sort({ name: 1 })
          .skip(skip)
          .limit(limit)
          .exec(),
        IncidentTypeModel.countDocuments(query).exec(),
      ]);

      const totalPages = Math.ceil(total / limit);

      logger.debug('Incident types found with pagination', {
        count: documents.length,
        total,
        page,
        limit,
        filters,
      });

      return {
        data: documents.map((doc) => this.toDomain(doc)),
        pagination: {
          page,
          limit,
          total,
          totalPages,
        },
      };
    } catch (error) {
      logger.error('Error finding incident types with pagination', error instanceof Error ? error : undefined);
      throw error;
    }
  }

  /**
   * Update an existing incident type
   */
  async update(incidentType: IncidentType): Promise<IncidentType> {
    try {
      const document = {
        name: incidentType.getName(),
        description: incidentType.getDescription(),
        severity: incidentType.getSeverity(),
        parentId: incidentType.getParentId(),
      };

      const updatedDoc = await IncidentTypeModel.findByIdAndUpdate(
        incidentType.getCode(),
        document,
        { new: true, runValidators: true }
      ).exec();

      if (!updatedDoc) {
        throw new NotFoundError('IncidentType', incidentType.getCode());
      }

      logger.info('Incident type updated', {
        code: updatedDoc._id,
      });

      return this.toDomain(updatedDoc);
    } catch (error) {
      logger.error('Error updating incident type', error instanceof Error ? error : undefined, {
        code: incidentType.getCode()
      });
      throw error;
    }
  }

  /**
   * Delete an incident type
   */
  async delete(code: string): Promise<void> {
    try {
      const result = await IncidentTypeModel.findByIdAndDelete(code).exec();

      if (!result) {
        throw new NotFoundError('IncidentType', code);
      }

      logger.info('Incident type deleted', { code });
    } catch (error) {
      logger.error('Error deleting incident type', error instanceof Error ? error : undefined, {
        code,
      });
      throw error;
    }
  }

  /**
   * Check if an incident type with the given code exists
   */
  async existsByCode(code: string): Promise<boolean> {
    try {
      const count = await IncidentTypeModel.countDocuments({ _id: code }).exec();
      return count > 0;
    } catch (error) {
      logger.error('Error checking incident type existence by code', error instanceof Error ? error : undefined);
      throw error;
    }
  }

  /**
   * Check if an incident type with the given name exists
   */
  async existsByName(name: string, excludeCode?: string): Promise<boolean> {
    try {
      const query: any = { name: { $regex: new RegExp(`^${this.escapeRegex(name)}$`, 'i') } };
      if (excludeCode) {
        query._id = { $ne: excludeCode };
      }
      const count = await IncidentTypeModel.countDocuments(query).exec();
      return count > 0;
    } catch (error) {
      logger.error('Error checking incident type existence by name', error instanceof Error ? error : undefined);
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
   * Find incident types by parent ID
   */
  async findByParentId(parentId: string): Promise<IncidentType[]> {
    try {
      const documents = await IncidentTypeModel.find({ parentId }).sort({ name: 1 }).exec();

      logger.debug('Incident type children found', {
        parentId,
        count: documents.length,
      });

      return documents.map((doc) => this.toDomain(doc));
    } catch (error) {
      logger.error('Error finding incident types by parent ID', error instanceof Error ? error : undefined, {
        parentId,
      });
      throw error;
    }
  }

  /**
   * Check if an incident type has any children
   */
  async hasChildren(code: string): Promise<boolean> {
    try {
      const count = await IncidentTypeModel.countDocuments({ parentId: code }).exec();
      return count > 0;
    } catch (error) {
      logger.error('Error checking for children', error instanceof Error ? error : undefined, {
        code,
      });
      throw error;
    }
  }

  /**
   * Find the maximum incident type code in the database
   * Used for generating new unique codes
   */
  async findMaxCode(): Promise<string | null> {
    try {
      const result = await IncidentTypeModel.findOne()
        .sort({ _id: -1 })
        .select('_id')
        .exec();

      if (!result) {
        return null;
      }

      return result._id.toString();
    } catch (error) {
      logger.error('Error finding max incident type code', error instanceof Error ? error : undefined);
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

    if (filters.severity) {
      query.severity = filters.severity;
    }

    // Handle parentId filter: null = root types, undefined = all, string = specific parent
    if (filters.parentId === null) {
      query.parentId = null;
    } else if (filters.parentId !== undefined) {
      query.parentId = filters.parentId;
    }

    if (filters.name) {
      query.name = { $regex: this.escapeRegex(filters.name), $options: 'i' }; // Case-insensitive search
    }

    return query;
  }

  /**
   * Escape special regex characters in a string
   */
  private escapeRegex(str: string): string {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  /**
   * Convert Mongoose document to domain entity
   */
  private toDomain(document: IIncidentTypeDocument): IncidentType {
    return new IncidentType({
      code: document._id.toString(),
      name: document.name,
      description: document.description || '',
      severity: document.severity as IncidentTypeSeverity,
      parentId: document.parentId || null,
      createdAt: new Date(document.createdAt),
    });
  }
}
