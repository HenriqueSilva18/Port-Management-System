/**
 * Vessel Visit Execution Controller
 * Handles HTTP requests for vessel visit execution management
 */

import { Request, Response, NextFunction } from 'express';
import { VesselVisitExecutionService } from '../../application/services/VesselVisitExecutionService';
import {
  CreateVesselVisitExecutionDTO,
  UpdateVesselVisitExecutionDTO,
  RecordArrivalDTO,
  RecordDepartureDTO,
  VesselVisitExecutionFilters
} from '../../application/dtos/VesselVisitExecutionDTO';

export class VesselVisitExecutionController {
  constructor(private readonly vveService: VesselVisitExecutionService) {}

  /**
   * Create a new vessel visit execution
   * POST /api/vessel-visit-executions
   */
  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const dto: CreateVesselVisitExecutionDTO = req.body;
      const execution = await this.vveService.createExecution(dto);

      res.status(201).json(execution);
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get vessel visit execution by ID
   * GET /api/vessel-visit-executions/:id
   */
  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const execution = await this.vveService.getExecution(id);

      res.status(200).json(execution);
    } catch (error) {
      next(error);
    }
  };

  /**
   * List vessel visit executions with filters and pagination
   * GET /api/vessel-visit-executions
   */
  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const filters: VesselVisitExecutionFilters = {
        vesselId: req.query.vesselId as string,
        operationPlanId: req.query.operationPlanId as string,
        status: req.query.status as any,
        arrivalAfter: req.query.arrivalAfter as string,
        arrivalBefore: req.query.arrivalBefore as string
      };

      const pagination = {
        page: parseInt(req.query.page as string) || 1,
        limit: parseInt(req.query.limit as string) || 10
      };

      const result = await this.vveService.listExecutions(filters, pagination);

      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  /**
   * Update a vessel visit execution
   * PUT /api/vessel-visit-executions/:id
   */
  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const dto: UpdateVesselVisitExecutionDTO = req.body;

      const execution = await this.vveService.updateExecution(id, dto);

      res.status(200).json(execution);
    } catch (error) {
      next(error);
    }
  };

  /**
   * Record arrival time
   * POST /api/vessel-visit-executions/:id/arrival
   */
  recordArrival = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const dto: RecordArrivalDTO = req.body;

      const execution = await this.vveService.recordArrival(id, dto);

      res.status(200).json(execution);
    } catch (error) {
      next(error);
    }
  };

  /**
   * Record departure time
   * POST /api/vessel-visit-executions/:id/departure
   */
  recordDeparture = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const dto: RecordDepartureDTO = req.body;

      const execution = await this.vveService.recordDeparture(id, dto);

      res.status(200).json(execution);
    } catch (error) {
      next(error);
    }
  };

  /**
   * Compare execution with operation plan
   * GET /api/vessel-visit-executions/:id/compare-plan
   */
  compareWithPlan = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const comparison = await this.vveService.compareWithPlan(id);

      res.status(200).json(comparison);
    } catch (error) {
      next(error);
    }
  };
}
