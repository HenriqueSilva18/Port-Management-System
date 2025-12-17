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
  constructor(private readonly vveService: VesselVisitExecutionService) { }

  /**
   * @swagger
   * /api/vessel-visit-executions:
   *   post:
   *     summary: Create a new vessel visit execution
   *     tags: [Vessel Visit Executions]
   *     security:
   *       - bearerAuth: []
   *     description: Creates a new VVE. Requires LOGISTICS_OPERATOR or ADMIN role.
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required: [vesselId, actualArrival]
   *             properties:
   *               vesselId:
   *                 type: string
   *                 example: VSL001
   *               operationPlanId:
   *                 type: string
   *                 example: OPL0000001
   *               actualArrival:
   *                 type: string
   *                 format: date-time
   *                 example: 2025-01-15T08:00:00Z
   *     responses:
   *       201:
   *         description: Vessel visit execution created successfully
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/VesselVisitExecution'
   *       400:
   *         $ref: '#/components/responses/ValidationError'
   *       401:
   *         $ref: '#/components/responses/UnauthorizedError'
   *       403:
   *         description: Forbidden - Requires LOGISTICS_OPERATOR or ADMIN role
   *       500:
   *         $ref: '#/components/responses/InternalServerError'
   */
  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const dto: CreateVesselVisitExecutionDTO = req.body;
      // Extract user info from authenticated request
      // The JwtMiddleware attaches the user info to req.user
      const user = (req as any).user;
      console.log('DEBUG: Full req.user object:', JSON.stringify(user, null, 2));
      console.log('DEBUG: Auth header:', req.headers.authorization);

      const author = user?.email || user?.userId || 'Unknown';
      console.log('DEBUG: Extracted author:', author);

      const execution = await this.vveService.createExecution(dto, author);

      res.status(201).json(execution);
    } catch (error) {
      next(error);
    }
  };

  /**
   * @swagger
   * /api/vessel-visit-executions/{id}:
   *   get:
   *     summary: Get vessel visit execution by ID
   *     tags: [Vessel Visit Executions]
   *     security:
   *       - bearerAuth: []
   *     description: Get vessel visit execution by ID. Requires LOGISTICS_OPERATOR or ADMIN role.
   *     parameters:
   *       - in: path
   *         name: id
   *         schema:
   *           type: string
   *         required: true
   *         description: VVE ID
   *     responses:
   *       200:
   *         description: Vessel visit execution details
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/VesselVisitExecution'
   *       401:
   *         $ref: '#/components/responses/UnauthorizedError'
   *       403:
   *         description: Forbidden - Requires LOGISTICS_OPERATOR or ADMIN role
   *       404:
   *         $ref: '#/components/responses/NotFoundError'
   *       500:
   *         $ref: '#/components/responses/InternalServerError'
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
   * @swagger
   * /api/vessel-visit-executions:
   *   get:
   *     summary: List vessel visit executions with filters and pagination
   *     tags: [Vessel Visit Executions]
   *     security:
   *       - bearerAuth: []
   *     description: List vessel visit executions with filters and pagination. Requires LOGISTICS_OPERATOR or ADMIN role.
   *     parameters:
   *       - in: query
   *         name: vesselId
   *         schema:
   *           type: string
   *         description: Filter by Vessel ID
   *       - in: query
   *         name: operationPlanId
   *         schema:
   *           type: string
   *         description: Filter by Operation Plan ID
   *       - in: query
   *         name: status
   *         schema:
   *           type: string
   *           enum: [IN_PROGRESS, COMPLETED, CANCELLED]
   *         description: Filter by status
   *       - in: query
   *         name: arrivalAfter
   *         schema:
   *           type: string
   *           format: date-time
   *         description: Filter by arrival date after
   *       - in: query
   *         name: arrivalBefore
   *         schema:
   *           type: string
   *           format: date-time
   *         description: Filter by arrival date before
   *       - in: query
   *         name: page
   *         schema:
   *           type: integer
   *           default: 1
   *         description: Page number
   *       - in: query
   *         name: limit
   *         schema:
   *           type: integer
   *           default: 10
   *         description: Items per page
   *     responses:
   *       200:
   *         description: List of vessel visit executions
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 data:
   *                   type: array
   *                   items:
   *                     $ref: '#/components/schemas/VesselVisitExecution'
   *                 pagination:
   *                   type: object
   *                   properties:
   *                     page: { type: integer }
   *                     limit: { type: integer }
   *                     total: { type: integer }
   *                     totalPages: { type: integer }
   *       401:
   *         $ref: '#/components/responses/UnauthorizedError'
   *       403:
   *         description: Forbidden - Requires LOGISTICS_OPERATOR or ADMIN role
   *       500:
   *         $ref: '#/components/responses/InternalServerError'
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
   * @swagger
   * /api/vessel-visit-executions/{id}:
   *   put:
   *     summary: Update a vessel visit execution
   *     tags: [Vessel Visit Executions]
   *     security:
   *       - bearerAuth: []
   *     description: Updates a VVE. Requires LOGISTICS_OPERATOR or ADMIN role.
   *     parameters:
   *       - in: path
   *         name: id
   *         schema:
   *           type: string
   *         required: true
   *         description: VVE ID
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             properties:
   *               status:
   *                 type: string
   *                 enum: [IN_PROGRESS, COMPLETED, CANCELLED]
   *               executedOperations:
   *                 type: array
   *                 items:
   *                   $ref: '#/components/schemas/ExecutedOperation'
   *     responses:
   *       200:
   *         description: Vessel visit execution updated successfully
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/VesselVisitExecution'
   *       400:
   *         $ref: '#/components/responses/ValidationError'
   *       401:
   *         $ref: '#/components/responses/UnauthorizedError'
   *       403:
   *         description: Forbidden - Requires LOGISTICS_OPERATOR or ADMIN role
   *       404:
   *         $ref: '#/components/responses/NotFoundError'
   *       500:
   *         $ref: '#/components/responses/InternalServerError'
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
  * @swagger
  * /api/vessel-visit-executions/{id}/arrival:
  *   post:
  *     summary: Record arrival time
  *     tags: [Vessel Visit Executions]
  *     security:
  *       - bearerAuth: []
  *     description: Records arrival time. Requires LOGISTICS_OPERATOR or ADMIN role.
  *     parameters:
  *       - in: path
  *         name: id
  *         schema:
  *           type: string
  *         required: true
  *         description: VVE ID
  *     requestBody:
  *       required: true
  *       content:
  *         application/json:
  *           schema:
  *             type: object
  *             required: [arrivalTime]
  *             properties:
  *               arrivalTime:
  *                 type: string
  *                 format: date-time
  *     responses:
  *       200:
  *         description: Arrival recorded successfully
  *         content:
  *           application/json:
  *             schema:
  *               $ref: '#/components/schemas/VesselVisitExecution'
  *       400:
  *         $ref: '#/components/responses/ValidationError'
  *       401:
  *         $ref: '#/components/responses/UnauthorizedError'
  *       403:
  *         description: Forbidden - Requires LOGISTICS_OPERATOR or ADMIN role
  *       404:
  *         $ref: '#/components/responses/NotFoundError'
  *       500:
  *         $ref: '#/components/responses/InternalServerError'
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
  * @swagger
  * /api/vessel-visit-executions/{id}/departure:
  *   post:
  *     summary: Record departure time
  *     tags: [Vessel Visit Executions]
  *     security:
  *       - bearerAuth: []
  *     description: Records departure time. Requires LOGISTICS_OPERATOR or ADMIN role.
  *     parameters:
  *       - in: path
  *         name: id
  *         schema:
  *           type: string
  *         required: true
  *         description: VVE ID
  *     requestBody:
  *       required: true
  *       content:
  *         application/json:
  *           schema:
  *             type: object
  *             required: [departureTime]
  *             properties:
  *               departureTime:
  *                 type: string
  *                 format: date-time
  *     responses:
  *       200:
  *         description: Departure recorded successfully
  *         content:
  *           application/json:
  *             schema:
  *               $ref: '#/components/schemas/VesselVisitExecution'
  *       400:
  *         $ref: '#/components/responses/ValidationError'
  *       401:
  *         $ref: '#/components/responses/UnauthorizedError'
  *       403:
  *         description: Forbidden - Requires LOGISTICS_OPERATOR or ADMIN role
  *       404:
  *         $ref: '#/components/responses/NotFoundError'
  *       500:
  *         $ref: '#/components/responses/InternalServerError'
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
  * @swagger
  * /api/vessel-visit-executions/{id}/compare-plan:
  *   get:
  *     summary: Compare execution with operation plan
  *     tags: [Vessel Visit Executions]
  *     security:
  *       - bearerAuth: []
  *     description: Compares VVE with its Operation Plan. Requires LOGISTICS_OPERATOR or ADMIN role.
  *     parameters:
  *       - in: path
  *         name: id
  *         schema:
  *           type: string
  *         required: true
  *         description: VVE ID
  *     responses:
  *       200:
  *         description: Comparison result
  *         content:
  *           application/json:
  *             schema:
  *               type: object
  *               properties:
  *                 vveId: { type: string }
  *                 operationPlanId: { type: string }
  *                 delays: { type: object }
  *                 deviations: { type: array }
  *       401:
  *         $ref: '#/components/responses/UnauthorizedError'
  *       403:
  *         description: Forbidden - Requires LOGISTICS_OPERATOR or ADMIN role
  *       404:
  *         $ref: '#/components/responses/NotFoundError'
  *       500:
  *         $ref: '#/components/responses/InternalServerError'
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
