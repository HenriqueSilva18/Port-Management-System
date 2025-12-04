/**
 * Incident Type Routes
 * Defines REST API endpoints for incident type management
 */

import { Router } from 'express';
import Joi from 'joi';
import { IncidentTypeController } from '../controllers/IncidentTypeController';
import { IncidentTypeService } from '../../application/services/IncidentTypeService';
import { IncidentTypeRepository } from '../../infrastructure/persistence/mongoose/repositories/IncidentTypeRepository';
import { validateBody, validateParams } from '../middlewares/validator';
import { jwtAuthMiddleware as jwtMiddleware } from '../../infrastructure/auth/JwtMiddleware';
import { requireRole } from '../../infrastructure/auth/RbacMiddleware';
import logger from '../../shared/logger/logger';

// Validation schemas
const createIncidentTypeSchema = Joi.object({
  name: Joi.string().max(100).required(),
  description: Joi.string().max(500).optional(),
  category: Joi.string().valid('OPERATIONAL', 'SAFETY', 'EQUIPMENT', 'WEATHER', 'OTHER').required()
});

const updateIncidentTypeSchema = Joi.object({
  name: Joi.string().max(100).optional(),
  description: Joi.string().max(500).optional(),
  category: Joi.string().valid('OPERATIONAL', 'SAFETY', 'EQUIPMENT', 'WEATHER', 'OTHER').optional()
}).min(1); // At least one field must be provided

const idParamSchema = Joi.object({
  id: Joi.string().pattern(/^INCTYPE\d{4}$/).required()
});

export default (app: Router) => {
  const route = Router();

  // Initialize dependencies
  const incidentTypeRepo = new IncidentTypeRepository();
  const incidentTypeService = new IncidentTypeService(incidentTypeRepo, logger);
  const controller = new IncidentTypeController(incidentTypeService);

  /**
   * @route   POST /api/incident-types
   * @desc    Create a new incident type
   * @access  Private (PORT_AUTHORITY_OFFICER, ADMIN)
   */
  route.post(
    '/',
    jwtMiddleware,
    requireRole('PORT_AUTHORITY_OFFICER', 'ADMIN'),
    validateBody(createIncidentTypeSchema),
    controller.create
  );

  /**
   * @route   GET /api/incident-types
   * @desc    List all incident types
   * @access  Private (All authenticated users)
   */
  route.get(
    '/',
    jwtMiddleware,
    controller.list
  );

  /**
   * @route   GET /api/incident-types/:id
   * @desc    Get incident type by ID
   * @access  Private (All authenticated users)
   */
  route.get(
    '/:id',
    jwtMiddleware,
    validateParams(idParamSchema),
    controller.getById
  );

  /**
   * @route   PUT /api/incident-types/:id
   * @desc    Update an incident type
   * @access  Private (PORT_AUTHORITY_OFFICER, ADMIN)
   */
  route.put(
    '/:id',
    jwtMiddleware,
    requireRole('PORT_AUTHORITY_OFFICER', 'ADMIN'),
    validateParams(idParamSchema),
    validateBody(updateIncidentTypeSchema),
    controller.update
  );

  app.use('/incident-types', route);
};
