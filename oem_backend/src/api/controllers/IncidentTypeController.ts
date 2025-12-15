/**
 * Incident Type Controller
 * Handles HTTP requests for incident type management
 * Implements REST API for US 4.1.12: Incident Types Catalog Management
 */

import { Request, Response, NextFunction } from 'express';
import { IncidentTypeService } from '../../application/services/IncidentTypeService';
import {
  CreateIncidentTypeDTO,
  UpdateIncidentTypeDTO,
  IncidentTypeFiltersDTO,
  IncidentTypeSeverityDTO
} from '../../application/dtos/IncidentTypeDTO';

export class IncidentTypeController {
  constructor(private readonly incidentTypeService: IncidentTypeService) { }

  /**
   * Create a new incident type
   * POST /api/incident-types
   */
  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const dto: CreateIncidentTypeDTO = req.body;
      const incidentType = await this.incidentTypeService.createIncidentType(dto);

      res.status(201).json(incidentType);
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get incident type by code
   * GET /api/incident-types/:code
   */
  getByCode = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { code } = req.params;
      const incidentType = await this.incidentTypeService.getIncidentType(code);

      res.status(200).json(incidentType);
    } catch (error) {
      next(error);
    }
  };

  /**
   * List all incident types with optional filters
   * GET /api/incident-types
   * Query params: severity, parentId, name, page, limit
   */
  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      // Use validatedQuery if set by validator middleware (Express 5 compatibility)
      const query = req.validatedQuery || req.query;
      const { severity, parentId, name, page, limit } = query as Record<string, string | undefined>;

      // Build filters from query params
      const filters: IncidentTypeFiltersDTO | undefined =
        (severity || parentId !== undefined || name) ? {
          severity: severity as IncidentTypeSeverityDTO | undefined,
          parentId: parentId === 'null' ? null : parentId as string | undefined,
          name: name as string | undefined
        } : undefined;

      // If pagination is requested
      if (page || limit) {
        const result = await this.incidentTypeService.listIncidentTypesPaginated(
          filters,
          page ? parseInt(page as string, 10) : 1,
          limit ? parseInt(limit as string, 10) : 20
        );
        res.status(200).json(result);
      } else {
        const incidentTypes = await this.incidentTypeService.listIncidentTypes(filters);
        res.status(200).json(incidentTypes);
      }
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get children of an incident type
   * GET /api/incident-types/:code/children
   */
  getChildren = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { code } = req.params;
      const children = await this.incidentTypeService.getChildren(code);

      res.status(200).json(children);
    } catch (error) {
      next(error);
    }
  };

  /**
   * Update an incident type
   * PUT /api/incident-types/:code
   */
  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { code } = req.params;
      const dto: UpdateIncidentTypeDTO = req.body;

      const incidentType = await this.incidentTypeService.updateIncidentType(code, dto);

      res.status(200).json(incidentType);
    } catch (error) {
      next(error);
    }
  };

  /**
   * Delete an incident type
   * DELETE /api/incident-types/:code
   */
  delete = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { code } = req.params;
      await this.incidentTypeService.deleteIncidentType(code);

      res.status(204).send();
    } catch (error) {
      next(error);
    }
  };
}
