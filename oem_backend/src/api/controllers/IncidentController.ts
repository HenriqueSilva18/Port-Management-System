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
  IncidentFilters,
  ResolveIncidentDTO,
  AssociateVveDTO
} from '../../application/dtos/IncidentDTO';

export class IncidentController {
  constructor(private readonly incidentService: IncidentService) { }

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
   * Get all active incidents
   * GET /api/incidents/active
   */
  getActive = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const incidents = await this.incidentService.getActiveIncidents();

      res.status(200).json(incidents);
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
      let isActive: boolean | undefined;
      if (req.query.isActive === 'true') isActive = true;
      else if (req.query.isActive === 'false') isActive = false;

      const filters: IncidentFilters = {
        vveId: req.query.vveId as string,
        vesselImo: req.query.vesselImo as string,
        incidentTypeId: req.query.incidentTypeId as string,
        description: req.query.description as string,
        severity: req.query.severity as any,
        status: req.query.status as any,
        isActive,
        startTimeAfter: req.query.startTimeAfter as string,
        startTimeBefore: req.query.startTimeBefore as string
      };

      const pagination = {
        page: parseInt(req.query.page as string) || 1,
        limit: parseInt(req.query.limit as string) || 10
      };

      console.log('List Incidents Query:', req.query);
      console.log('Parsed Filters:', filters);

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
   * Resolve an incident (set end time and compute duration)
   * POST /api/incidents/:id/resolve
   */
  resolve = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const dto: ResolveIncidentDTO = req.body;

      const incident = await this.incidentService.resolveIncident(id, dto);

      res.status(200).json(incident);
    } catch (error) {
      next(error);
    }
  };

  /**
   * Associate a VVE with an incident
   * POST /api/incidents/:id/vves
   */
  associateVve = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const dto: AssociateVveDTO = req.body;

      const incident = await this.incidentService.associateVve(id, dto);

      res.status(200).json(incident);
    } catch (error) {
      next(error);
    }
  };

  /**
   * Detach a VVE from an incident
   * DELETE /api/incidents/:id/vves/:vveId
   */
  detachVve = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id, vveId } = req.params;

      const incident = await this.incidentService.detachVve(id, vveId);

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

  /**
   * Delete an incident
   * DELETE /api/incidents/:id
   */
  delete = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;

      await this.incidentService.deleteIncident(id);

      res.status(204).send();
    } catch (error) {
      next(error);
    }
  };
}
