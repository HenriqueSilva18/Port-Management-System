/**
 * Vessel Visit Execution Controller
 * Handles HTTP requests for vessel visit execution management
 */

import { Request, Response, NextFunction } from 'express';
import { VesselVisitExecutionService } from '../../application/services/VesselVisitExecutionService';
import {
  CreateVesselVisitExecutionDTO,
  UpdateVesselVisitExecutionDTO,
  UpdateExecutedOperationsDTO,
  RecordArrivalDTO,
  RecordDepartureDTO,
  RecordBerthDTO,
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
   *                 example: IMO0000001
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
      const query = req.validatedQuery || req.query;
      console.log('DEBUG: List Execution Query Params:', query);

      const filters: VesselVisitExecutionFilters = {
        vesselId: query.vesselId as string,
        operationPlanId: query.operationPlanId as string,
        status: query.status as any,
        arrivalAfter: query.arrivalAfter as string,
        arrivalBefore: query.arrivalBefore as string
      };

      const pagination = {
        page: parseInt(query.page as string) || 1,
        limit: parseInt(query.limit as string) || 10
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
  * /api/vessel-visit-executions/{id}/complete:
  *   post:
  *     summary: Mark VVE as completed (US 4.1.11)
  *     tags: [Vessel Visit Executions]
  *     security:
  *       - bearerAuth: []
  *     description: Marks a VVE as COMPLETED, providing actual unberth and departure times. Requires LOGISTICS_OPERATOR or ADMIN role.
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
  *             required: [unberthTime, departureTime]
  *             properties:
  *               unberthTime:
  *                 type: string
  *                 format: date-time
  *               departureTime:
  *                 type: string
  *                 format: date-time
  *     responses:
  *       200:
  *         description: Vessel visit execution completed successfully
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
  complete = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const dto = req.body;

      const execution = await this.vveService.completeExecution(id, dto);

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

  /**
  * @swagger
  * /api/vessel-visit-executions/{id}/berth-dock:
  *   patch:
  *     summary: Record berth time and dock (US 4.1.8)
  *     tags: [Vessel Visit Executions]
  *     security:
  *       - bearerAuth: []
  *     description: Updates VVE with actual berth time and dock. Automatically adds warning if dock differs from planned.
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
  *             required: [berthTime, dockId]
  *             properties:
  *               berthTime:
  *                 type: string
  *                 format: date-time
  *                 example: 2025-12-27T10:00:00Z
  *               dockId:
  *                 type: string
  *                 example: DCK0000001
  *     responses:
  *       200:
  *         description: Berth and dock recorded successfully
  *         content:
  *           application/json:
  *             schema:
  *               allOf:
  *                 - $ref: '#/components/schemas/VesselVisitExecution'
  *                 - type: object
  *                   properties:
  *                     dockDiscrepancyWarning:
  *                       type: string
  *                       description: Warning message if dock differs from planned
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
  recordBerth = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const dto: RecordBerthDTO = req.body;
      const user = (req as any).user;
      const author = user?.email || user?.userId || 'Unknown';

      const execution = await this.vveService.recordBerthAndDock(id, dto, author);

      res.status(200).json(execution);
    } catch (error) {
      next(error);
    }
  };

  /**
  * @swagger
  * /api/vessel-visit-executions/{id}/operations:
  *   patch:
  *     summary: Update executed operations (US 4.1.9)
  *     tags: [Vessel Visit Executions]
  *     security:
  *       - bearerAuth: []
  *     description: Updates all executed operations for a VVE with audit logging. Allows operator to modify start/end times and resources.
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
  *             required: [executedOperations, operatorId, operatorEmail]
  *             properties:
  *               executedOperations:
  *                 type: array
  *                 items:
  *                   type: object
  *                   properties:
  *                     operationId:
  *                       type: string
  *                     cargoType:
  *                       type: string
  *                     quantity:
  *                       type: number
  *                     actualDuration:
  *                       type: number
  *                     resourcesUsed:
  *                       type: array
  *                       items:
  *                         type: string
  *                     actualStart:
  *                       type: string
  *                       format: date-time
  *                     actualEnd:
  *                       type: string
  *                       format: date-time
  *                     status:
  *                       type: string
  *                       enum: [STARTED, COMPLETED, DELAYED]
  *                     plannedOperationSequence:
  *                       type: number
  *               operatorId:
  *                 type: string
  *                 example: user-123
  *               operatorEmail:
  *                 type: string
  *                 example: operator@example.com
  *     responses:
  *       200:
  *         description: Executed operations updated successfully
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
  updateOperations = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const dto: UpdateExecutedOperationsDTO = req.body;

      const execution = await this.vveService.updateExecutedOperations(id, dto);

      res.status(200).json(execution);
    } catch (error) {
      next(error);
    }
  };

  /**
  * @swagger
  * /api/vessel-visit-executions/{id}/update-logs:
  *   get:
  *     summary: Get update logs for VVE (US 4.1.8)
  *     tags: [Vessel Visit Executions]
  *     security:
  *       - bearerAuth: []
  *     description: Returns all audit log entries for a specific VVE.
  *     parameters:
  *       - in: path
  *         name: id
  *         schema:
  *           type: string
  *         required: true
  *         description: VVE ID
  *     responses:
  *       200:
  *         description: Update logs retrieved successfully
  *         content:
  *           application/json:
  *             schema:
  *               type: array
  *               items:
  *                 type: object
  *                 properties:
  *                   id:
  *                     type: string
  *                   vveId:
  *                     type: string
  *                   updateType:
  *                     type: string
  *                     enum: [BERTH_DOCK, ARRIVAL, DEPARTURE, OPERATIONS, STATUS]
  *                   previousValues:
  *                     type: object
  *                   newValues:
  *                     type: object
  *                   dockDiscrepancy:
  *                     type: object
  *                     properties:
  *                       plannedDockId:
  *                         type: string
  *                       actualDockId:
  *                         type: string
  *                       warning:
  *                         type: string
  *                   author:
  *                     type: string
  *                   timestamp:
  *                     type: string
  *                     format: date-time
  *       401:
  *         $ref: '#/components/responses/UnauthorizedError'
  *       403:
  *         description: Forbidden - Requires LOGISTICS_OPERATOR or ADMIN role
  *       500:
  *         $ref: '#/components/responses/InternalServerError'
  */
  getUpdateLogs = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const logs = await this.vveService.getUpdateLogs(id);

      res.status(200).json(logs);
    } catch (error) {
      next(error);
    }
  };

  /**
  * @swagger
  * /api/vessel-visit-executions/{id}:
  *   delete:
  *     summary: Delete a vessel visit execution
  *     tags: [Vessel Visit Executions]
  *     security:
  *       - bearerAuth: []
  *     description: Deletes a VVE. Cannot delete completed VVEs. Requires ADMIN role.
  *     parameters:
  *       - in: path
  *         name: id
  *         schema:
  *           type: string
  *         required: true
  *         description: VVE ID
  *     responses:
  *       204:
  *         description: Vessel visit execution deleted successfully
  *       400:
  *         description: Cannot delete completed VVE
  *       401:
  *         $ref: '#/components/responses/UnauthorizedError'
  *       403:
  *         description: Forbidden - Requires ADMIN role
  *       404:
  *         $ref: '#/components/responses/NotFoundError'
  *       500:
  *         $ref: '#/components/responses/InternalServerError'
  */
  delete = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      await this.vveService.deleteExecution(id);

      res.status(204).send();
    } catch (error) {
      next(error);
    }
  };

  /**
  * @swagger
  * /api/vessel-visit-executions/check-notification/{notificationId}:
  *   get:
  *     summary: Check if VVE exists for notification
  *     tags: [Vessel Visit Executions]
  *     security:
  *       - bearerAuth: []
  *     description: Checks if a VVE already exists for a given notification ID.
  *     parameters:
  *       - in: path
  *         name: notificationId
  *         schema:
  *           type: string
  *         required: true
  *         description: Notification ID
  *     responses:
  *       200:
  *         description: Check result
  *         content:
  *           application/json:
  *             schema:
  *               type: object
  *               properties:
  *                 exists:
  *                   type: boolean
  *       401:
  *         $ref: '#/components/responses/UnauthorizedError'
  *       500:
  *         $ref: '#/components/responses/InternalServerError'
  */
  checkNotificationVve = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { notificationId } = req.params;
      const exists = await this.vveService.existsForNotification(notificationId);

      res.status(200).json({ exists });
    } catch (error) {
      next(error);
    }
  };
}
