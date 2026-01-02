/**
 * Incident Type Service
 * Application layer service for managing incident types
 * Implements business logic for US 4.1.12: Incident Types Catalog Management
 */

import { IIncidentTypeRepository } from '../../domain/repositories/IIncidentTypeRepository';
import { IncidentType } from '../../domain/entities/IncidentType';
import { IncidentTypeCode } from '../../domain/value-objects/IncidentTypeCode';
import { IncidentTypeSeverity } from '../../domain/value-objects/IncidentTypeSeverity';
import { Logger } from '../../shared/logger/logger';
import { NotFoundError, BusinessRuleError, ValidationError } from '../../shared/errors';
import {
  IncidentTypeDTO,
  CreateIncidentTypeDTO,
  UpdateIncidentTypeDTO,
  IncidentTypeFiltersDTO,
  PaginatedIncidentTypesDTO,
  IncidentTypeSeverityDTO
} from '../dtos/IncidentTypeDTO';
import { IncidentTypeMapper } from '../mappers/IncidentTypeMapper';

export class IncidentTypeService {
  constructor(
    private readonly incidentTypeRepo: IIncidentTypeRepository,
    private readonly logger: Logger
  ) { }

  /**
   * Create a new incident type
   * Generates a unique code and validates parent exists if specified
   */
  async createIncidentType(dto: CreateIncidentTypeDTO): Promise<IncidentTypeDTO> {
    this.logger.info('Creating incident type', { name: dto.name });

    try {
      // Check name uniqueness
      const nameExists = await this.incidentTypeRepo.existsByName(dto.name);
      if (nameExists) {
        throw new BusinessRuleError(`Incident type with name '${dto.name}' already exists`);
      }

      // Validate parent exists if specified
      if (dto.parentId) {
        const parentExists = await this.incidentTypeRepo.existsByCode(dto.parentId);
        if (!parentExists) {
          throw new NotFoundError('Parent Incident Type', dto.parentId);
        }
      }

      // Generate new code
      const code = await this.generateIncidentTypeCode();

      // Create domain entity
      const incidentType = IncidentTypeMapper.toDomain(dto, code);

      // Save to repository
      const savedType = await this.incidentTypeRepo.save(incidentType);

      this.logger.info('Incident type created successfully', { code: savedType.getCode() });

      return IncidentTypeMapper.toDTO(savedType);
    } catch (error) {
      this.logger.error('Error creating incident type', error as Error, { dto });
      throw error;
    }
  }

  /**
   * Get incident type by code
   */
  async getIncidentType(code: string): Promise<IncidentTypeDTO> {
    this.logger.info('Fetching incident type', { code });

    try {
      // Validate code format
      if (!IncidentTypeCode.isValid(code)) {
        throw new ValidationError('code', 'Invalid incident type code format. Must be T-INC followed by 3 digits.');
      }

      const incidentType = await this.incidentTypeRepo.findByCode(code);

      if (!incidentType) {
        throw new NotFoundError('Incident Type', code);
      }

      return IncidentTypeMapper.toDTO(incidentType);
    } catch (error) {
      this.logger.error('Error fetching incident type', error as Error, { code });
      throw error;
    }
  }

  /**
   * List all incident types with optional filters
   */
  async listIncidentTypes(filters?: IncidentTypeFiltersDTO): Promise<IncidentTypeDTO[]> {
    this.logger.info('Listing incident types', { filters });

    try {
      // Convert DTO filters to domain filters
      const domainFilters = filters ? {
        severity: filters.severity as unknown as IncidentTypeSeverity | undefined,
        parentId: filters.parentId,
        name: filters.name
      } : undefined;

      const incidentTypes = await this.incidentTypeRepo.findAll(domainFilters);
      return IncidentTypeMapper.toDTOArray(incidentTypes);
    } catch (error) {
      this.logger.error('Error listing incident types', error as Error);
      throw error;
    }
  }

  /**
   * List all incident types with pagination
   */
  async listIncidentTypesPaginated(
    filters?: IncidentTypeFiltersDTO,
    page: number = 1,
    limit: number = 20
  ): Promise<PaginatedIncidentTypesDTO> {
    this.logger.info('Listing incident types with pagination', { filters, page, limit });

    try {
      // Convert DTO filters to domain filters
      const domainFilters = filters ? {
        severity: filters.severity as unknown as IncidentTypeSeverity | undefined,
        parentId: filters.parentId,
        name: filters.name
      } : undefined;

      const result = await this.incidentTypeRepo.findAllPaginated(
        domainFilters,
        { page, limit }
      );

      return {
        data: IncidentTypeMapper.toDTOArray(result.data),
        pagination: result.pagination
      };
    } catch (error) {
      this.logger.error('Error listing incident types with pagination', error as Error);
      throw error;
    }
  }

  /**
   * Get children of an incident type
   */
  async getChildren(parentCode: string): Promise<IncidentTypeDTO[]> {
    this.logger.info('Fetching children of incident type', { parentCode });

    try {
      // Validate code format
      if (!IncidentTypeCode.isValid(parentCode)) {
        throw new ValidationError('code', 'Invalid incident type code format. Must be T-INC followed by 3 digits.');
      }

      // Check parent exists
      const parentExists = await this.incidentTypeRepo.existsByCode(parentCode);
      if (!parentExists) {
        throw new NotFoundError('Incident Type', parentCode);
      }

      const children = await this.incidentTypeRepo.findByParentId(parentCode);
      return IncidentTypeMapper.toDTOArray(children);
    } catch (error) {
      this.logger.error('Error fetching children', error as Error, { parentCode });
      throw error;
    }
  }

  /**
   * Update an incident type
   */
  async updateIncidentType(code: string, dto: UpdateIncidentTypeDTO): Promise<IncidentTypeDTO> {
    this.logger.info('Updating incident type', { code, dto });

    try {
      // Validate code format
      if (!IncidentTypeCode.isValid(code)) {
        throw new ValidationError('code', 'Invalid incident type code format. Must be T-INC followed by 3 digits.');
      }

      const existingType = await this.incidentTypeRepo.findByCode(code);

      if (!existingType) {
        throw new NotFoundError('Incident Type', code);
      }

      // Check name uniqueness if updating name
      if (dto.name && dto.name !== existingType.getName()) {
        const nameExists = await this.incidentTypeRepo.existsByName(dto.name, code);
        if (nameExists) {
          throw new BusinessRuleError(`Incident type with name '${dto.name}' already exists`);
        }
      }

      // Validate new parent exists if specified
      if (dto.parentId !== undefined && dto.parentId !== null) {
        // Check for self-reference
        if (dto.parentId === code) {
          throw new BusinessRuleError('Incident type cannot be its own parent');
        }

        const parentExists = await this.incidentTypeRepo.existsByCode(dto.parentId);
        if (!parentExists) {
          throw new NotFoundError('Parent Incident Type', dto.parentId);
        }

        // Check for circular reference (new parent is a descendant of this type)
        const wouldCreateCycle = await this.wouldCreateCycle(code, dto.parentId);
        if (wouldCreateCycle) {
          throw new BusinessRuleError('Cannot set parent: would create a circular hierarchy');
        }
      }

      // Apply updates
      const updatedType = IncidentTypeMapper.applyUpdate(existingType, dto);

      // Save to repository
      const savedType = await this.incidentTypeRepo.update(updatedType);

      this.logger.info('Incident type updated successfully', { code });

      return IncidentTypeMapper.toDTO(savedType);
    } catch (error) {
      this.logger.error('Error updating incident type', error as Error, { code, dto });
      throw error;
    }
  }

  /**
   * Delete an incident type
   * Cannot delete if it has children
   */
  async deleteIncidentType(code: string): Promise<void> {
    this.logger.info('Deleting incident type', { code });

    try {
      // Validate code format
      if (!IncidentTypeCode.isValid(code)) {
        throw new ValidationError('code', 'Invalid incident type code format. Must be T-INC followed by 3 digits.');
      }

      const existingType = await this.incidentTypeRepo.findByCode(code);

      if (!existingType) {
        throw new NotFoundError('Incident Type', code);
      }

      // Check if has children
      const hasChildren = await this.incidentTypeRepo.hasChildren(code);
      if (hasChildren) {
        throw new BusinessRuleError(
          'Cannot delete incident type with children. Delete child types first.'
        );
      }

      await this.incidentTypeRepo.delete(code);

      this.logger.info('Incident type deleted successfully', { code });
    } catch (error) {
      this.logger.error('Error deleting incident type', error as Error, { code });
      throw error;
    }
  }

  /**
   * Generate a new incident type code
   * Format: T-INC001
   * Uses findMaxCode to ensure unique codes even after deletions
   */
  private async generateIncidentTypeCode(): Promise<string> {
    // Find the maximum existing code number
    const maxCode = await this.incidentTypeRepo.findMaxCode();
    
    let nextNumber: number;
    if (maxCode) {
      // Extract the number from the code (e.g., "T-INC003" -> 3)
      const match = maxCode.match(/^T-INC(\d+)$/);
      if (match) {
        nextNumber = parseInt(match[1], 10) + 1;
      } else {
        // Fallback to count + 1 if code format is unexpected
        const count = await this.incidentTypeRepo.count();
        nextNumber = count + 1;
      }
    } else {
      // No incident types exist, start from 1
      nextNumber = 1;
    }

    if (nextNumber > 999) {
      throw new BusinessRuleError('Maximum number of incident types (999) reached');
    }

    return IncidentTypeCode.generate(nextNumber).getValue();
  }

  /**
   * Check if setting a parent would create a circular reference
   */
  private async wouldCreateCycle(typeCode: string, newParentCode: string): Promise<boolean> {
    // Walk up the hierarchy from the new parent to see if we reach the type
    let currentCode: string | null = newParentCode;
    const visited = new Set<string>();

    while (currentCode) {
      if (currentCode === typeCode) {
        return true; // Found the type in ancestors - would create cycle
      }

      if (visited.has(currentCode)) {
        break; // Already visited - prevent infinite loop in case of existing cycle
      }
      visited.add(currentCode);

      const type = await this.incidentTypeRepo.findByCode(currentCode);
      currentCode = type?.getParentId() ?? null;
    }

    return false;
  }
}
