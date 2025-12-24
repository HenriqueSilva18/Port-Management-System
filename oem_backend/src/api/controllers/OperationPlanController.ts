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
import { CreateOperationPlanDTO, UpdateOperationPlanDTO, SearchOperationPlansDTO } from '../../application/dtos/OperationPlanDTO';
import logger from '../../shared/logger/logger';

export class OperationPlanController {
  constructor(private readonly operationPlanService: OperationPlanService) { }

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
   * @swagger
   * /api/operation-plans:
   *   get:
   *     summary: Search and list operation plans
   *     description: |
   *       Search operation plans with advanced filtering by date range, vessel, dock, and status.
   *       Supports sorting and pagination. Implements User Story 4.1.3.
   *     tags: [Operation Plans]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: query
   *         name: startDate
   *         schema:
   *           type: string
   *           pattern: '^\d{2}-\d{2}-\d{4}$'
   *         description: Start date in DD-MM-YYYY format
   *         example: '01-12-2024'
   *       - in: query
   *         name: endDate
   *         schema:
   *           type: string
   *           pattern: '^\d{2}-\d{2}-\d{4}$'
   *         description: End date in DD-MM-YYYY format
   *         example: '31-12-2024'
   *       - in: query
   *         name: date
   *         schema:
   *           type: string
   *           pattern: '^\d{2}-\d{2}-\d{4}$'
   *         description: Single date in DD-MM-YYYY format (alternative to startDate/endDate)
   *         example: '15-12-2024'
   *       - in: query
   *         name: vesselId
   *         schema:
   *           type: string
   *         description: Exact vessel ID/IMO match
   *         example: 'IMO1234567'
   *       - in: query
   *         name: vesselName
   *         schema:
   *           type: string
   *         description: Partial vessel name match (case-insensitive)
   *         example: 'Atlantic'
   *       - in: query
   *         name: dockIds
   *         schema:
   *           type: string
   *         description: Comma-separated list of dock IDs
   *         example: 'DCK0000001,DCK0000002'
   *       - in: query
   *         name: statuses
   *         schema:
   *           type: string
   *           enum: [DRAFT, SAVED, ACTIVE, COMPLETED]
   *         description: Comma-separated list of status values
   *         example: 'SAVED,ACTIVE'
   *       - in: query
   *         name: sortBy
   *         schema:
   *           type: string
   *           enum: [startTime, vesselName, expectedDelay, createdAt]
   *           default: startTime
   *         description: Field to sort by
   *       - in: query
   *         name: sortOrder
   *         schema:
   *           type: string
   *           enum: [asc, desc]
   *           default: asc
   *         description: Sort order (ascending or descending)
   *       - in: query
   *         name: page
   *         schema:
   *           type: integer
   *           minimum: 1
   *           default: 1
   *         description: Page number (1-indexed)
   *       - in: query
   *         name: limit
   *         schema:
   *           type: integer
   *           minimum: 1
   *           maximum: 100
   *           default: 20
   *         description: Items per page
   *     responses:
   *       200:
   *         description: Paginated list of operation plans
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 data:
   *                   type: array
   *                   items:
   *                     $ref: '#/components/schemas/OperationPlan'
   *                 pagination:
   *                   type: object
   *                   properties:
   *                     page:
   *                       type: integer
   *                     limit:
   *                       type: integer
   *                     total:
   *                       type: integer
   *                     totalPages:
   *                       type: integer
   *       400:
   *         description: Invalid query parameters (e.g., invalid date format, invalid status)
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ValidationError'
   *       401:
   *         $ref: '#/components/responses/UnauthorizedError'
   *       403:
   *         $ref: '#/components/responses/ForbiddenError'
   *       500:
   *         $ref: '#/components/responses/InternalServerError'
   */
  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      // Build SearchOperationPlansDTO from query parameters
      const searchDto: SearchOperationPlansDTO = {
        // Date filters
        startDate: req.query.startDate as string | undefined,
        endDate: req.query.endDate as string | undefined,
        date: req.query.date as string | undefined,

        // Vessel filters
        vesselId: req.query.vesselId as string | undefined,
        vesselName: req.query.vesselName as string | undefined,

        // Dock filters
        dockIds: req.query.dockIds as string | undefined,

        // Status filters
        statuses: req.query.statuses as string | undefined,

        // Sorting
        sortBy: req.query.sortBy as 'startTime' | 'vesselName' | 'expectedDelay' | 'createdAt' | undefined,
        sortOrder: req.query.sortOrder as 'asc' | 'desc' | undefined,

        // Pagination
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
  /**
   * Get missing operation plans for a specific date
   * GET /api/operation-plans/missing?date=YYYY-MM-DD
   */
  getMissing = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const dateStr = req.query.date as string;
      if (!dateStr) {
        res.status(400).json({ message: 'Date parameter is required' });
        return;
      }

      const date = new Date(dateStr);
      if (isNaN(date.getTime())) {
        res.status(400).json({ message: 'Invalid date format' });
        return;
      }

      const token = req.headers.authorization;
      const missingPlans = await this.operationPlanService.getMissingOperationPlans(date, token);

      res.status(200).json(missingPlans);
    } catch (error) {
      next(error);
    }
  };

  /**
   * Regenerate operation plans for a specific date
   * POST /api/operation-plans/regenerate
   */
  regenerate = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { date, algorithmType } = req.body;

      if (!date || !algorithmType) {
        res.status(400).json({ message: 'Date and algorithmType are required' });
        return;
      }

      const targetDate = new Date(date);
      if (isNaN(targetDate.getTime())) {
        res.status(400).json({ message: 'Invalid date format' });
        return;
      }

      // Extract author info from authenticated user
      const authorId = (req as any).user?.sub || 'system';
      const authorName = (req as any).user?.email || (req as any).user?.name || (req as any).user?.preferred_username || 'System';

      const token = req.headers.authorization;

      await this.operationPlanService.regenerateOperationPlans(
        targetDate,
        algorithmType,
        { id: authorId, name: authorName },
        token
      );

      res.status(200).json({ message: 'Operation plans regenerated successfully' });
    } catch (error) {
      next(error);
    }
  };
}
