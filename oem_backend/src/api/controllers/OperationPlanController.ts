/**
 * Operation Plan Controller
 * Handles HTTP requests for operation plan management
 * 
 * @swagger
 * tags:
 *   name: Operation Plans
 *   description: API endpoints for managing operation plans
 */

import { Request, Response, NextFunction } from 'express';
import { OperationPlanService } from '../../application/services/OperationPlanService';
import { CreateOperationPlanDTO, UpdateOperationPlanDTO, OperationPlanFilters } from '../../application/dtos/OperationPlanDTO';
import logger from '../../shared/logger/logger';

export class OperationPlanController {
  constructor(private readonly operationPlanService: OperationPlanService) {}

  /**
   * @swagger
   * /api/operation-plans:
   *   post:
   *     summary: Create a new operation plan
   *     tags: [Operation Plans]
   *     security:
   *       - bearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             $ref: '#/components/schemas/CreateOperationPlan'
   *     responses:
   *       201:
   *         description: Operation plan created successfully
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/OperationPlan'
   *       400:
   *         $ref: '#/components/responses/ValidationError'
   *       401:
   *         $ref: '#/components/responses/UnauthorizedError'
   *       403:
   *         $ref: '#/components/responses/ForbiddenError'
   *       500:
   *         $ref: '#/components/responses/InternalServerError'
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
   * List operation plans with filters and pagination
   * GET /api/operation-plans
   */
  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const filters: OperationPlanFilters = {
        vesselVisitId: req.query.vesselVisitId as string,
        createdAfter: req.query.createdAfter as string,
        createdBefore: req.query.createdBefore as string
      };

      const pagination = {
        page: parseInt(req.query.page as string) || 1,
        limit: parseInt(req.query.limit as string) || 10
      };

      const result = await this.operationPlanService.listOperationPlans(filters, pagination);

      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  /**
   * Update an operation plan
   * PUT /api/operation-plans/:id
   */
  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const dto: UpdateOperationPlanDTO = req.body;

      const operationPlan = await this.operationPlanService.updateOperationPlan(id, dto);

      res.status(200).json(operationPlan);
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
