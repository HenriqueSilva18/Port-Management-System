/**
 * Operation Plan Controller
 * Handles HTTP requests for operation plan management
 */

import { Request, Response, NextFunction } from 'express';
import { OperationPlanService } from '../../application/services/OperationPlanService';
import { CreateOperationPlanDTO, UpdateOperationPlanDTO, SearchOperationPlansDTO } from '../../application/dtos/OperationPlanDTO';
import logger from '../../shared/logger/logger';

export class OperationPlanController {
  constructor(private readonly operationPlanService: OperationPlanService) { }

  /**
   * Create a new operation plan
   * POST /api/operation-plans
   */
  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const dto: CreateOperationPlanDTO = req.body;
      const operationPlan = await this.operationPlanService.createOperationPlan(dto);
      res.status(201).json(operationPlan);
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get operation plan by ID
   * GET /api/operation-plans/:id
   */
  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const operationPlan = await this.operationPlanService.getOperationPlan(id);
      res.status(200).json(operationPlan);
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get operation plan by notification ID
   * GET /api/operation-plans/notification/:notificationId
   */
  getByNotificationId = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { notificationId } = req.params;
      const operationPlan = await this.operationPlanService.getOperationPlanByNotificationId(notificationId);
      res.status(200).json(operationPlan);
    } catch (error) {
      next(error);
    }
  };

  /**
   * List operation plans with filters and pagination
   * GET /api/operation-plans
   */
  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const searchDto: SearchOperationPlansDTO = {
        startDate: req.query.startDate as string | undefined,
        endDate: req.query.endDate as string | undefined,
        date: req.query.date as string | undefined,
        notificationId: req.query.notificationId as string | undefined,
        vesselName: req.query.vesselName as string | undefined,
        vesselIMO: req.query.vesselIMO as string | undefined,
        assignedResources: req.query.assignedResources as string | undefined,
        statuses: req.query.statuses as string | undefined,
        operationType: req.query.operationType as 'LOADING' | 'UNLOADING' | undefined,
        sortBy: req.query.sortBy as 'startTime' | 'createdAt' | 'sequenceNumber' | undefined,
        sortOrder: req.query.sortOrder as 'asc' | 'desc' | undefined,
        page: req.query.page ? parseInt(req.query.page as string, 10) : undefined,
        limit: req.query.limit ? parseInt(req.query.limit as string, 10) : undefined
      };

      const result = await this.operationPlanService.searchOperationPlans(searchDto);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  /**
   * Update an operation plan with validation (US 4.1.4)
   * PUT /api/operation-plans/:id
   * Returns warnings for resource conflicts without blocking the update
   */
  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const dto: UpdateOperationPlanDTO = req.body;

      // Extract auth token to pass to C# backend for resource availability checks
      const authHeader = req.headers.authorization;
      const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : undefined;

      const result = await this.operationPlanService.updateOperationPlanWithValidation(id, dto, token);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  /**
   * Validate operation plan changes without saving (US 4.1.4)
   * POST /api/operation-plans/:id/validate
   * Returns warnings for resource conflicts without persisting changes
   */
  validate = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const dto: UpdateOperationPlanDTO = req.body;

      // Extract auth token to pass to C# backend for resource availability checks
      const authHeader = req.headers.authorization;
      const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : undefined;

      const result = await this.operationPlanService.validateOperationPlanChanges(id, dto, token);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  /**
   * Regenerate all operation plans for a specific date (US 4.1.5)
   * POST /api/operation-plans/regenerate
   */
  regenerate = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { date, algorithmType } = req.body;

      // Extract author info from authenticated user
      const authorId = (req as any).user?.sub || 'system';
      const authorEmail = (req as any).user?.email || (req as any).user?.preferred_username || 'system@system';
      const authorName = (req as any).user?.name || (req as any).user?.preferred_username || 'System';

      logger.info('Regenerating plans for date', { date, algorithmType, authorId });

      const result = await this.operationPlanService.regeneratePlansForDate(
        date,
        algorithmType,
        authorId,
        authorEmail,
        authorName
      );

      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  /**
   * Delete an operation plan
   * DELETE /api/operation-plans/:id
   */
  delete = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      await this.operationPlanService.deleteOperationPlan(id);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  };
}
