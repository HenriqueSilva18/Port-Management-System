/**
 * Incident Controller
 * Handles HTTP requests for incident management
 */

import { Request, Response, NextFunction } from 'express';
import { IncidentService } from '../../application/services/IncidentService';
import {
  CreateIncidentDTO,
  UpdateIncidentDTO,
  AddIncidentNoteDTO,
  IncidentFilters
} from '../../application/dtos/IncidentDTO';

export class IncidentController {
  constructor(private readonly incidentService: IncidentService) {}

  /**
   * Create a new incident
   * POST /api/incidents
   */
  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const dto: CreateIncidentDTO = req.body;
      const incident = await this.incidentService.createIncident(dto);

      res.status(201).json(incident);
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get incident by ID
   * GET /api/incidents/:id
   */
  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const incident = await this.incidentService.getIncident(id);

      res.status(200).json(incident);
    } catch (error) {
      next(error);
    }
  };

  /**
   * List incidents with filters and pagination
   * GET /api/incidents
   */
  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const filters: IncidentFilters = {
        vesselVisitExecutionId: req.query.vesselVisitExecutionId as string,
        incidentTypeId: req.query.incidentTypeId as string,
        severity: req.query.severity as any,
        status: req.query.status as any,
        occurredAfter: req.query.occurredAfter as string,
        occurredBefore: req.query.occurredBefore as string
      };

      const pagination = {
        page: parseInt(req.query.page as string) || 1,
        limit: parseInt(req.query.limit as string) || 10
      };

      const result = await this.incidentService.listIncidents(filters, pagination);

      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  /**
   * Update an incident
   * PUT /api/incidents/:id
   */
  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const dto: UpdateIncidentDTO = req.body;

      const incident = await this.incidentService.updateIncident(id, dto);

      res.status(200).json(incident);
    } catch (error) {
      next(error);
    }
  };

  /**
   * Add a note to an incident
   * POST /api/incidents/:id/notes
   */
  addNote = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const dto: AddIncidentNoteDTO = req.body;

      const incident = await this.incidentService.addNote(id, dto);

      res.status(200).json(incident);
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get frequent incidents analytics
   * GET /api/incidents/analytics/frequent
   */
  getFrequentIncidents = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const startDate = req.query.startDate as string;
      const endDate = req.query.endDate as string;

      const analytics = await this.incidentService.getFrequentIncidents(startDate, endDate);

      res.status(200).json(analytics);
    } catch (error) {
      next(error);
    }
  };
}
