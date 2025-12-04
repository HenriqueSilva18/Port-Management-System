/**
 * Incident Type Controller
 * Handles HTTP requests for incident type management
 */

import { Request, Response, NextFunction } from 'express';
import { IncidentTypeService } from '../../application/services/IncidentTypeService';
import { CreateIncidentTypeDTO, UpdateIncidentTypeDTO } from '../../application/dtos/IncidentTypeDTO';

export class IncidentTypeController {
  constructor(private readonly incidentTypeService: IncidentTypeService) {}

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
   * Get incident type by ID
   * GET /api/incident-types/:id
   */
  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const incidentType = await this.incidentTypeService.getIncidentType(id);

      res.status(200).json(incidentType);
    } catch (error) {
      next(error);
    }
  };

  /**
   * List all incident types
   * GET /api/incident-types
   */
  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const incidentTypes = await this.incidentTypeService.listIncidentTypes();

      res.status(200).json(incidentTypes);
    } catch (error) {
      next(error);
    }
  };

  /**
   * Update an incident type
   * PUT /api/incident-types/:id
   */
  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const dto: UpdateIncidentTypeDTO = req.body;

      const incidentType = await this.incidentTypeService.updateIncidentType(id, dto);

      res.status(200).json(incidentType);
    } catch (error) {
      next(error);
    }
  };
}
