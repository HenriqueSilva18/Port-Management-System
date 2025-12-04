/**
 * Incident Type Service
 * Application layer service for managing incident types
 */

import { IncidentTypeRepository } from '../../infrastructure/persistence/mongoose/repositories/IncidentTypeRepository';
import { Logger } from '../../shared/logger/logger';
import { NotFoundError } from '../../shared/errors';
import { IncidentTypeDTO, CreateIncidentTypeDTO, UpdateIncidentTypeDTO } from '../dtos/IncidentTypeDTO';

export class IncidentTypeService {
  constructor(
    private readonly incidentTypeRepo: IncidentTypeRepository,
    private readonly logger: Logger
  ) {}

  /**
   * Create a new incident type
   */
  async createIncidentType(dto: CreateIncidentTypeDTO): Promise<IncidentTypeDTO> {
    this.logger.info('Creating incident type', { name: dto.name });

    try {
      // Generate new ID
      const id = await this.generateIncidentTypeId();

      // Save to repository
      const savedType = await this.incidentTypeRepo.save({
        id,
        name: dto.name,
        description: dto.description || '',
        category: dto.category,
        createdAt: new Date()
      });

      this.logger.info('Incident type created successfully', { id: savedType.id });

      return {
        id: savedType.id,
        name: savedType.name,
        description: savedType.description || '',
        category: savedType.category as any,
        createdAt: savedType.createdAt.toISOString()
      };
    } catch (error) {
      this.logger.error('Error creating incident type', error as Error, { dto });
      throw error;
    }
  }

  /**
   * Get incident type by ID
   */
  async getIncidentType(id: string): Promise<IncidentTypeDTO> {
    this.logger.info('Fetching incident type', { id });

    try {
      const incidentType = await this.incidentTypeRepo.findById(id);

      if (!incidentType) {
        throw new NotFoundError('Incident Type', id);
      }

      return {
        id: incidentType.id,
        name: incidentType.name,
        description: incidentType.description || '',
        category: incidentType.category as any,
        createdAt: incidentType.createdAt.toISOString()
      };
    } catch (error) {
      this.logger.error('Error fetching incident type', error as Error, { id });
      throw error;
    }
  }

  /**
   * List all incident types
   */
  async listIncidentTypes(): Promise<IncidentTypeDTO[]> {
    this.logger.info('Listing incident types');

    try {
      const incidentTypes = await this.incidentTypeRepo.findAll();
      return incidentTypes.map(type => ({
        id: type.id,
        name: type.name,
        description: type.description || '',
        category: type.category as any,
        createdAt: type.createdAt.toISOString()
      }));
    } catch (error) {
      this.logger.error('Error listing incident types', error as Error);
      throw error;
    }
  }

  /**
   * Update an incident type
   */
  async updateIncidentType(id: string, dto: UpdateIncidentTypeDTO): Promise<IncidentTypeDTO> {
    this.logger.info('Updating incident type', { id, dto });

    try {
      const existingType = await this.incidentTypeRepo.findById(id);

      if (!existingType) {
        throw new NotFoundError('Incident Type', id);
      }

      // Update with new values
      const updatedType = await this.incidentTypeRepo.update({
        id: existingType.id,
        name: dto.name || existingType.name,
        description: dto.description !== undefined ? dto.description : existingType.description,
        category: dto.category || existingType.category,
        createdAt: existingType.createdAt
      });

      this.logger.info('Incident type updated successfully', { id });

      return {
        id: updatedType.id,
        name: updatedType.name,
        description: updatedType.description || '',
        category: updatedType.category as any,
        createdAt: updatedType.createdAt.toISOString()
      };
    } catch (error) {
      this.logger.error('Error updating incident type', error as Error, { id, dto });
      throw error;
    }
  }

  /**
   * Generate a new incident type ID
   * Format: INCTYPE0001
   */
  private async generateIncidentTypeId(): Promise<string> {
    const count = await this.incidentTypeRepo.count();
    const nextNumber = count + 1;
    return `INCTYPE${nextNumber.toString().padStart(4, '0')}`;
  }
}
