/**
 * Incident Routes
 * Defines REST API endpoints for incident management
 */

import { Router } from 'express';
import Joi from 'joi';
import { IncidentController } from '../controllers/IncidentController';
import { IncidentService } from '../../application/services/IncidentService';
import { IncidentRepository } from '../../infrastructure/persistence/mongoose/repositories/IncidentRepository';
import { VesselVisitExecutionRepository } from '../../infrastructure/persistence/mongoose/repositories/VesselVisitExecutionRepository';
import { validateBody, validateQuery, validateParams } from '../middlewares/validator';
import { jwtAuthMiddleware as jwtMiddleware } from '../../infrastructure/auth/JwtMiddleware';
import { requireRole } from '../../infrastructure/auth/RbacMiddleware';
import logger from '../../shared/logger/logger';

// Validation schemas
const createIncidentSchema = Joi.object({
  incidentTypeId: Joi.string().required(),
  startTime: Joi.string().isoDate().required(),
  severity: Joi.string().valid('MINOR', 'MAJOR', 'CRITICAL').required(),
  description: Joi.string().max(1000).required(),
  affectedVveIds: Joi.array().items(Joi.string().pattern(/^VVE\d{7}$/)).optional(),
  vveAssociationType: Joi.string().valid('ALL_ACTIVE', 'SPECIFIC', 'UPCOMING').optional(),
  createdBy: Joi.string().required()
});

const updateIncidentSchema = Joi.object({
  incidentTypeId: Joi.string().optional(),
  startTime: Joi.string().isoDate().optional(),
  severity: Joi.string().valid('MINOR', 'MAJOR', 'CRITICAL').optional(),
  status: Joi.string().valid('OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED').optional(),
  description: Joi.string().max(1000).optional(),
  vveAssociationType: Joi.string().valid('ALL_ACTIVE', 'SPECIFIC', 'UPCOMING').optional(),
  affectedVveIds: Joi.array().items(Joi.string().pattern(/^VVE\d{7}$/)).optional()
}).min(1); // At least one field must be provided

const resolveIncidentSchema = Joi.object({
  endTime: Joi.string().isoDate().required()
});

const associateVveSchema = Joi.object({
  vveId: Joi.string().pattern(/^VVE\d{7}$/).required()
});

const addNoteSchema = Joi.object({
  text: Joi.string().max(500).required(),
  addedBy: Joi.string().required()
});

const listQuerySchema = Joi.object({
  vveId: Joi.string().pattern(/^VVE\d{7}$/).optional(),
  vesselImo: Joi.string().optional(),
  incidentTypeId: Joi.string().optional(),
  description: Joi.string().optional(),
  severity: Joi.string().valid('MINOR', 'MAJOR', 'CRITICAL').optional(),
  status: Joi.string().valid('OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED').optional(),
  isActive: Joi.boolean().optional(),
  startTimeAfter: Joi.string().isoDate().optional(),
  startTimeBefore: Joi.string().isoDate().optional(),
  page: Joi.number().integer().min(1).optional(),
  limit: Joi.number().integer().min(1).max(100).optional()
});

const analyticsQuerySchema = Joi.object({
  startDate: Joi.string().isoDate().required(),
  endDate: Joi.string().isoDate().required()
});

const idParamSchema = Joi.object({
  id: Joi.string().pattern(/^INC\d{7}$/).required()
});

const vveIdParamSchema = Joi.object({
  id: Joi.string().pattern(/^INC\d{7}$/).required(),
  vveId: Joi.string().pattern(/^VVE\d{7}$/).required()
});

export default (app: Router) => {
  const route = Router();

  // Initialize dependencies
  const incidentRepo = new IncidentRepository();
  const vveRepo = new VesselVisitExecutionRepository();
  const incidentService = new IncidentService(incidentRepo, vveRepo, logger);
  const controller = new IncidentController(incidentService);

  /**
   * @route   GET /api/incidents/active
   * @desc    Get all active incidents (no end time)
   * @access  Private (All authenticated users)
   * @note    This route must be defined BEFORE /:id to avoid conflicts
   */
  route.get(
    '/active',
    jwtMiddleware,
    controller.getActive
  );

  /**
   * @route   GET /api/incidents/analytics/frequent
   * @desc    Get frequent incidents analytics
   * @access  Private (All authenticated users)
   * @note    This route must be defined BEFORE /:id to avoid conflicts
   */
  route.get(
    '/analytics/frequent',
    jwtMiddleware,
    validateQuery(analyticsQuerySchema),
    controller.getFrequentIncidents
  );

  /**
   * @route   POST /api/incidents
   * @desc    Create a new incident
   * @access  Private (LOGISTICS_OPERATOR, PORT_AUTHORITY_OFFICER, ADMIN)
   */
  route.post(
    '/',
    jwtMiddleware,
    requireRole('LOGISTICS_OPERATOR', 'PORT_AUTHORITY_OFFICER', 'ADMIN'),
    validateBody(createIncidentSchema),
    controller.create
  );

  /**
   * @route   GET /api/incidents
   * @desc    List all incidents with filters and pagination
   * @access  Private (All authenticated users)
   */
  route.get(
    '/',
    jwtMiddleware,
    validateQuery(listQuerySchema),
    controller.list
  );

  /**
   * @route   GET /api/incidents/:id
   * @desc    Get incident by ID
   * @access  Private (All authenticated users)
   */
  route.get(
    '/:id',
    jwtMiddleware,
    validateParams(idParamSchema),
    controller.getById
  );

  /**
   * @route   PUT /api/incidents/:id
   * @desc    Update an incident
   * @access  Private (LOGISTICS_OPERATOR, PORT_AUTHORITY_OFFICER, ADMIN)
   */
  route.put(
    '/:id',
    jwtMiddleware,
    requireRole('LOGISTICS_OPERATOR', 'PORT_AUTHORITY_OFFICER', 'ADMIN'),
    validateParams(idParamSchema),
    validateBody(updateIncidentSchema),
    controller.update
  );

  /**
   * @route   POST /api/incidents/:id/resolve
   * @desc    Resolve an incident (set end time and compute duration)
   * @access  Private (LOGISTICS_OPERATOR, PORT_AUTHORITY_OFFICER, ADMIN)
   */
  route.post(
    '/:id/resolve',
    jwtMiddleware,
    requireRole('LOGISTICS_OPERATOR', 'PORT_AUTHORITY_OFFICER', 'ADMIN'),
    validateParams(idParamSchema),
    validateBody(resolveIncidentSchema),
    controller.resolve
  );

  /**
   * @route   POST /api/incidents/:id/vves
   * @desc    Associate a VVE with an incident
   * @access  Private (LOGISTICS_OPERATOR, PORT_AUTHORITY_OFFICER, ADMIN)
   */
  route.post(
    '/:id/vves',
    jwtMiddleware,
    requireRole('LOGISTICS_OPERATOR', 'PORT_AUTHORITY_OFFICER', 'ADMIN'),
    validateParams(idParamSchema),
    validateBody(associateVveSchema),
    controller.associateVve
  );

  /**
   * @route   DELETE /api/incidents/:id/vves/:vveId
   * @desc    Detach a VVE from an incident
   * @access  Private (LOGISTICS_OPERATOR, PORT_AUTHORITY_OFFICER, ADMIN)
   */
  route.delete(
    '/:id/vves/:vveId',
    jwtMiddleware,
    requireRole('LOGISTICS_OPERATOR', 'PORT_AUTHORITY_OFFICER', 'ADMIN'),
    validateParams(vveIdParamSchema),
    controller.detachVve
  );

  /**
   * @route   POST /api/incidents/:id/notes
   * @desc    Add a note to an incident
   * @access  Private (LOGISTICS_OPERATOR, PORT_AUTHORITY_OFFICER, ADMIN)
   */
  route.post(
    '/:id/notes',
    jwtMiddleware,
    requireRole('LOGISTICS_OPERATOR', 'PORT_AUTHORITY_OFFICER', 'ADMIN'),
    validateParams(idParamSchema),
    validateBody(addNoteSchema),
    controller.addNote
  );

  /**
   * @route   DELETE /api/incidents/:id
   * @desc    Delete an incident
   * @access  Private (LOGISTICS_OPERATOR, PORT_AUTHORITY_OFFICER, ADMIN)
   */
  route.delete(
    '/:id',
    jwtMiddleware,
    requireRole('LOGISTICS_OPERATOR', 'PORT_AUTHORITY_OFFICER', 'ADMIN'),
    validateParams(idParamSchema),
    controller.delete
  );

  app.use('/incidents', route);
};
