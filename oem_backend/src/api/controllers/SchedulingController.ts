/**
 * Scheduling Controller
 * 
 * Handles HTTP requests for scheduling operations.
 * Provides endpoints for generating, saving, and listing operation plans.
 * 
 * @swagger
 * tags:
 *   name: Scheduling
 *   description: API endpoints for operation plan scheduling
 */

import { Request, Response, NextFunction } from 'express';
import { GeneratePlanUseCase } from '../../application/services/scheduling/GeneratePlanUseCase';
import { SavePlanUseCase } from '../../application/services/scheduling/SavePlanUseCase';
import { ListPlansUseCase, ListPlansRequestDTO } from '../../application/services/scheduling/ListPlansUseCase';
import {
    GeneratePlanRequestDTO,
    SavePlanRequestDTO
} from '../../application/dtos/SchedulingDTO';
import { Logger } from '../../shared/logger/logger';

/**
 * Scheduling Controller
 */
export class SchedulingController {
    constructor(
        private readonly generatePlanUseCase: GeneratePlanUseCase,
        private readonly savePlanUseCase: SavePlanUseCase,
        private readonly listPlansUseCase: ListPlansUseCase,
        private readonly logger: Logger
    ) { }

    /**
     * @swagger
     * /api/plans/generate:
     *   post:
     *     summary: Generate an operation plan preview
     *     tags: [Scheduling]
     *     security:
     *       - bearerAuth: []
     *     requestBody:
     *       required: true
     *       content:
     *         application/json:
     *           schema:
     *             type: object
     *             required:
     *               - targetDate
     *               - algorithmType
     *             properties:
     *               targetDate:
     *                 type: string
     *                 format: date
     *                 description: Target date for scheduling (YYYY-MM-DD)
     *                 example: "2025-12-15"
     *               algorithmType:
     *                 type: string
     *                 enum: [simple, optimal]
     *                 description: Scheduling algorithm to use
     *                 example: "simple"
     *     responses:
     *       200:
     *         description: Operation plan generated successfully
     *         content:
     *           application/json:
     *             schema:
     *               $ref: '#/components/schemas/GeneratePlanResponse'
     *       400:
     *         $ref: '#/components/responses/ValidationError'
     *       401:
     *         $ref: '#/components/responses/UnauthorizedError'
     *       500:
     *         $ref: '#/components/responses/InternalServerError'
     */
    generate = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            this.logger.info('Received generate plan request', {
                targetDate: req.body.targetDate,
                algorithmType: req.body.algorithmType
            });

            // Extract author info from authenticated user
            const authorId = (req as any).user?.sub || 'system';
            const authorEmail = (req as any).user?.email || (req as any).user?.preferred_username || (req as any).user?.name || 'iarti@system';
            const authorName = (req as any).user?.name || (req as any).user?.preferred_username || 'System';

            const request: GeneratePlanRequestDTO = {
                targetDate: req.body.targetDate,
                algorithmType: req.body.algorithmType,
                authorId,
                authorEmail,
                authorName
            };

            const token = req.headers.authorization;
            const response = await this.generatePlanUseCase.execute(request, token);

            res.status(200).json(response);
        } catch (error) {
            next(error);
        }
    };

    /**
     * @swagger
     * /api/plans/save:
     *   post:
     *     summary: Save a confirmed operation plan
     *     tags: [Scheduling]
     *     security:
     *       - bearerAuth: []
     *     requestBody:
     *       required: true
     *       content:
     *         application/json:
     *           schema:
     *             type: object
     *             required:
     *               - plan
     *             properties:
     *               plan:
     *                 $ref: '#/components/schemas/GeneratePlanResponse'
     *     responses:
     *       200:
     *         description: Operation plan saved successfully
     *         content:
     *           application/json:
     *             schema:
     *               $ref: '#/components/schemas/SavePlanResponse'
     *       400:
     *         $ref: '#/components/responses/ValidationError'
     *       401:
     *         $ref: '#/components/responses/UnauthorizedError'
     *       500:
     *         $ref: '#/components/responses/InternalServerError'
     */
    save = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            this.logger.info('Received save plan request', {
                planId: req.body.plan?.id
            });

            const request: SavePlanRequestDTO = {
                plan: req.body.plan
            };

            const response = await this.savePlanUseCase.execute(request);

            res.status(200).json(response);
        } catch (error) {
            next(error);
        }
    };

    /**
     * @swagger
     * /api/plans:
     *   get:
     *     summary: List saved operation plans
     *     tags: [Scheduling]
     *     security:
     *       - bearerAuth: []
     *     parameters:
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
     *       - in: query
     *         name: vesselVisitId
     *         schema:
     *           type: string
     *         description: Filter by Vessel Visit ID
     *     responses:
     *       200:
     *         description: List of operation plans
     *         content:
     *           application/json:
     *             schema:
     *               $ref: '#/components/schemas/ListPlansResponse'
     *       401:
     *         $ref: '#/components/responses/UnauthorizedError'
     *       500:
     *         $ref: '#/components/responses/InternalServerError'
     */
    list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const page = parseInt(req.query.page as string) || 1;
            const limit = parseInt(req.query.limit as string) || 10;
            const notificationId = req.query.notificationId as string;
            const createdAfter = req.query.createdAfter as string;
            const createdBefore = req.query.createdBefore as string;

            this.logger.info('Received list plans request', {
                page,
                limit,
                notificationId
            });

            const request: ListPlansRequestDTO = {
                page,
                limit,
                notificationId,
                createdAfter,
                createdBefore
            };

            const response = await this.listPlansUseCase.execute(request);

            res.status(200).json(response);
        } catch (error) {
            next(error);
        }
    };
}
