/**
 * Scheduling Routes
 * 
 * Defines REST API endpoints for operation plan scheduling.
 * Includes validation, authentication, and role-based access control.
 */

import { Router } from 'express';
import Joi from 'joi';
import { SchedulingController } from '../controllers/SchedulingController';
import { GeneratePlanUseCase } from '../../application/services/scheduling/GeneratePlanUseCase';
import { SavePlanUseCase } from '../../application/services/scheduling/SavePlanUseCase';
import { ListPlansUseCase } from '../../application/services/scheduling/ListPlansUseCase';
import { SimpleSchedulingAlgorithm } from '../../infrastructure/scheduling/SimpleSchedulingAlgorithm';
import { OptimalSchedulingAlgorithm } from '../../infrastructure/scheduling/OptimalSchedulingAlgorithm';
import { HeuristicSchedulingAlgorithm } from '../../infrastructure/scheduling/HeuristicSchedulingAlgorithm';
import { GeneticSchedulingAlgorithm } from '../../infrastructure/scheduling/GeneticSchedulingAlgorithm';
import { VvnRestClient } from '../../infrastructure/http/VvnRestClient';
import { OemRestClient } from '../../infrastructure/http/OemRestClient';
import { OperationPlanRepository } from '../../infrastructure/persistence/mongoose/repositories/OperationPlanRepository';
import { ISchedulingAlgorithm } from '../../domain/services/ISchedulingAlgorithm';
import { AlgorithmType } from '../../domain/entities/ScheduledOperationPlan';
import { validateBody } from '../middlewares/validator';
import { jwtAuthMiddleware as jwtMiddleware } from '../../infrastructure/auth/JwtMiddleware';
import { requireRole } from '../../infrastructure/auth/RbacMiddleware';
import logger from '../../shared/logger/logger';

// Validation schemas
const generatePlanSchema = Joi.object({
    targetDate: Joi.string()
        .pattern(/^\d{4}-\d{2}-\d{2}$/)
        .required()
        .messages({
            'string.pattern.base': 'Target date must be in YYYY-MM-DD format',
            'any.required': 'Target date is required'
        }),
    algorithmType: Joi.string()
        .valid('simple', 'optimal', 'heuristic', 'genetic')
        .required()
        .messages({
            'any.only': 'Algorithm type must be one of: "simple", "optimal", "heuristic", "genetic"',
            'any.required': 'Algorithm type is required'
        })
});

const resourceAssignmentSchema = Joi.object({
    resourceId: Joi.string().required(),
    resourceType: Joi.string().valid('CRANE', 'TUGBOAT', 'PILOT', 'WORKER_TEAM').required(),
    resourceName: Joi.string().required(),
    assignedFrom: Joi.string().isoDate().required(),
    assignedTo: Joi.string().isoDate().required(),
    quantity: Joi.number().positive().required(),
    operationId: Joi.string().required()
});

const plannedOperationSchema = Joi.object({
    operationId: Joi.string().required(),
    cargoType: Joi.string().required(),
    quantity: Joi.number().min(0).required(),
    estimatedDuration: Joi.number().positive().required(),
    assignedResources: Joi.array().items(Joi.string()).required(),
    scheduledStart: Joi.string().isoDate().required(),
    scheduledEnd: Joi.string().isoDate().required()
});

const vvnSummarySchema = Joi.object({
    vvnId: Joi.string().required(),
    vesselId: Joi.string().required(),
    vesselName: Joi.string().required(),
    estimatedArrival: Joi.string().isoDate().required(),
    estimatedDeparture: Joi.string().isoDate().required(),
    berthId: Joi.string().required()
});

const metadataSchema = Joi.object({
    creationDate: Joi.string().isoDate().required(),
    author: Joi.string().required(),
    authorId: Joi.string().required(),
    authorEmail: Joi.string().allow('', null).optional(),
    algorithmUsed: Joi.string().valid('simple', 'optimal', 'heuristic', 'genetic').required()
});

const savePlanSchema = Joi.object({
    plan: Joi.object({
        id: Joi.string().required(),
        targetDate: Joi.string().isoDate().required(),
        vvnCount: Joi.number().integer().min(0).required(),
        vvnSummaries: Joi.array().items(vvnSummarySchema).required(),
        plannedOperations: Joi.array().items(plannedOperationSchema).min(1).required(),
        resourceAssignments: Joi.array().items(resourceAssignmentSchema).required(),
        metadata: metadataSchema.required(),
        warnings: Joi.array().items(Joi.string()).optional()
    }).required()
});

export default (app: Router) => {
    const route = Router();

    // Initialize dependencies
    // VVN API Client
    const vvnApiClient = new VvnRestClient(logger);

    // OEM API Client
    const oemApiClient = new OemRestClient(logger);

    // Repositories
    const operationPlanRepository = new OperationPlanRepository();

    // Scheduling Algorithms (Strategy Pattern)
    const schedulingAlgorithms = new Map<AlgorithmType, ISchedulingAlgorithm>();
    schedulingAlgorithms.set('simple', new SimpleSchedulingAlgorithm());
    schedulingAlgorithms.set('optimal', new OptimalSchedulingAlgorithm());
    schedulingAlgorithms.set('heuristic', new HeuristicSchedulingAlgorithm());
    schedulingAlgorithms.set('genetic', new GeneticSchedulingAlgorithm());

    // Use Cases
    const generatePlanUseCase = new GeneratePlanUseCase(
        vvnApiClient,
        schedulingAlgorithms,
        logger
    );

    const savePlanUseCase = new SavePlanUseCase(
        operationPlanRepository,
        logger
    );

    const listPlansUseCase = new ListPlansUseCase(
        operationPlanRepository,
        logger
    );

    // Controller
    const controller = new SchedulingController(
        generatePlanUseCase,
        savePlanUseCase,
        listPlansUseCase,
        logger
    );

    /**
     * @route   POST /api/plans/generate
     * @desc    Generate an operation plan preview for a target date
     * @access  Private (LOGISTICS_OPERATOR, ADMIN, TESTER)
     */
    route.post(
        '/generate',
        jwtMiddleware,
        requireRole('LOGISTICS_OPERATOR', 'ADMIN', 'TESTER'),
        validateBody(generatePlanSchema),
        controller.generate
    );

    /**
     * @route   POST /api/plans/save
     * @desc    Save a confirmed operation plan to OEM Backend
     * @access  Private (LOGISTICS_OPERATOR, ADMIN)
     */
    route.post(
        '/save',
        jwtMiddleware,
        requireRole('LOGISTICS_OPERATOR', 'ADMIN'),
        validateBody(savePlanSchema),
        controller.save
    );

    /**
     * @route   GET /api/plans
     * @desc    List saved operation plans
     * @access  Private (LOGISTICS_OPERATOR, ADMIN)
     */
    route.get(
        '/',
        jwtMiddleware,
        requireRole('LOGISTICS_OPERATOR', 'ADMIN'),
        controller.list
    );

    app.use('/plans', route);
};
