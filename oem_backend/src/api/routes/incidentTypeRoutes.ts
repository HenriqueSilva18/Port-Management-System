/**
 * Incident Type Routes
 * Defines REST API endpoints for incident type management
 * Implements US 4.1.12: Incident Types Catalog Management
 */

import { Router } from 'express';
import Joi from 'joi';
import { IncidentTypeController } from '../controllers/IncidentTypeController';
import { IncidentTypeService } from '../../application/services/IncidentTypeService';
import { IncidentTypeRepository } from '../../infrastructure/persistence/mongoose/repositories/IncidentTypeRepository';
import { validateBody, validateParams, validateQuery } from '../middlewares/validator';
import { jwtAuthMiddleware as jwtMiddleware } from '../../infrastructure/auth/JwtMiddleware';
import { requireRole } from '../../infrastructure/auth/RbacMiddleware';
import logger from '../../shared/logger/logger';

// Validation schemas
const createIncidentTypeSchema = Joi.object({
  name: Joi.string().max(100).required(),
  description: Joi.string().max(500).allow('').optional(),
  severity: Joi.string().valid('MINOR', 'MAJOR', 'CRITICAL').required(),
  parentId: Joi.string().pattern(/^T-INC\d{3}$/).optional()
});

const updateIncidentTypeSchema = Joi.object({
  name: Joi.string().max(100).optional(),
  description: Joi.string().max(500).allow('').optional(),
  severity: Joi.string().valid('MINOR', 'MAJOR', 'CRITICAL').optional(),
  parentId: Joi.string().pattern(/^T-INC\d{3}$/).allow(null).optional()
}).min(1); // At least one field must be provided

const codeParamSchema = Joi.object({
  code: Joi.string().pattern(/^T-INC\d{3}$/).required()
    .messages({
      'string.pattern.base': 'Incident type code must follow format T-INC001'
    })
});

const listQuerySchema = Joi.object({
  severity: Joi.string().valid('MINOR', 'MAJOR', 'CRITICAL').optional(),
  parentId: Joi.alternatives().try(
    Joi.string().pattern(/^T-INC\d{3}$/),
    Joi.string().valid('null')  // Special value to get root types
  ).optional(),
  name: Joi.string().max(100).optional(),
  page: Joi.number().integer().min(1).optional(),
  limit: Joi.number().integer().min(1).max(100).optional()
});

export default (app: Router) => {
  const route = Router();

  // Initialize dependencies
  const incidentTypeRepo = new IncidentTypeRepository();
  const incidentTypeService = new IncidentTypeService(incidentTypeRepo, logger);
  const controller = new IncidentTypeController(incidentTypeService);

  /**
   * @swagger
   * /api/incident-types:
   *   post:
   *     summary: Create a new incident type
   *     tags: [Incident Types]
   *     security:
   *       - bearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required:
   *               - name
   *               - severity
   *             properties:
   *               name:
   *                 type: string
   *                 maxLength: 100
   *                 example: "Equipment Failure"
   *               description:
   *                 type: string
   *                 maxLength: 500
   *                 example: "Mechanical or electrical equipment malfunction"
   *               severity:
   *                 type: string
   *                 enum: [MINOR, MAJOR, CRITICAL]
   *                 example: "MAJOR"
   *               parentId:
   *                 type: string
   *                 pattern: "^T-INC\\d{3}$"
   *                 example: "T-INC001"
   *                 description: "Parent incident type code (for hierarchy)"
   *     responses:
   *       201:
   *         description: Incident type created successfully
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/IncidentType'
   *       400:
   *         $ref: '#/components/responses/ValidationError'
   *       401:
   *         $ref: '#/components/responses/UnauthorizedError'
   *       404:
   *         description: Parent incident type not found
   */
  route.post(
    '/',
    jwtMiddleware,
    requireRole('PORT_AUTHORITY_OFFICER', 'ADMIN'),
    validateBody(createIncidentTypeSchema),
    controller.create
  );

  /**
   * @swagger
   * /api/incident-types:
   *   get:
   *     summary: List all incident types
   *     tags: [Incident Types]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: query
   *         name: severity
   *         schema:
   *           type: string
   *           enum: [MINOR, MAJOR, CRITICAL]
   *         description: Filter by severity
   *       - in: query
   *         name: parentId
   *         schema:
   *           type: string
   *         description: Filter by parent code (use 'null' for root types only)
   *       - in: query
   *         name: name
   *         schema:
   *           type: string
   *         description: Filter by name (partial match)
   *       - in: query
   *         name: page
   *         schema:
   *           type: integer
   *           minimum: 1
   *         description: Page number for pagination
   *       - in: query
   *         name: limit
   *         schema:
   *           type: integer
   *           minimum: 1
   *           maximum: 100
   *         description: Items per page
   *     responses:
   *       200:
   *         description: List of incident types
   *         content:
   *           application/json:
   *             schema:
   *               type: array
   *               items:
   *                 $ref: '#/components/schemas/IncidentType'
   *       401:
   *         $ref: '#/components/responses/UnauthorizedError'
   */
  route.get(
    '/',
    jwtMiddleware,
    validateQuery(listQuerySchema),
    controller.list
  );

  /**
   * @swagger
   * /api/incident-types/{code}:
   *   get:
   *     summary: Get incident type by code
   *     tags: [Incident Types]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: code
   *         required: true
   *         schema:
   *           type: string
   *           pattern: "^T-INC\\d{3}$"
   *         example: "T-INC001"
   *         description: Incident type code
   *     responses:
   *       200:
   *         description: Incident type details
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/IncidentType'
   *       401:
   *         $ref: '#/components/responses/UnauthorizedError'
   *       404:
   *         $ref: '#/components/responses/NotFoundError'
   */
  route.get(
    '/:code',
    jwtMiddleware,
    validateParams(codeParamSchema),
    controller.getByCode
  );

  /**
   * @swagger
   * /api/incident-types/{code}/children:
   *   get:
   *     summary: Get children of an incident type
   *     tags: [Incident Types]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: code
   *         required: true
   *         schema:
   *           type: string
   *           pattern: "^T-INC\\d{3}$"
   *         example: "T-INC001"
   *         description: Parent incident type code
   *     responses:
   *       200:
   *         description: List of child incident types
   *         content:
   *           application/json:
   *             schema:
   *               type: array
   *               items:
   *                 $ref: '#/components/schemas/IncidentType'
   *       401:
   *         $ref: '#/components/responses/UnauthorizedError'
   *       404:
   *         $ref: '#/components/responses/NotFoundError'
   */
  route.get(
    '/:code/children',
    jwtMiddleware,
    validateParams(codeParamSchema),
    controller.getChildren
  );

  /**
   * @swagger
   * /api/incident-types/{code}:
   *   put:
   *     summary: Update an incident type
   *     tags: [Incident Types]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: code
   *         required: true
   *         schema:
   *           type: string
   *           pattern: "^T-INC\\d{3}$"
   *         example: "T-INC001"
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             minProperties: 1
   *             properties:
   *               name:
   *                 type: string
   *                 maxLength: 100
   *               description:
   *                 type: string
   *                 maxLength: 500
   *               severity:
   *                 type: string
   *                 enum: [MINOR, MAJOR, CRITICAL]
   *               parentId:
   *                 type: string
   *                 nullable: true
   *                 pattern: "^T-INC\\d{3}$"
   *                 description: "Set parent or null to make root"
   *     responses:
   *       200:
   *         description: Incident type updated
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/IncidentType'
   *       400:
   *         $ref: '#/components/responses/ValidationError'
   *       401:
   *         $ref: '#/components/responses/UnauthorizedError'
   *       404:
   *         $ref: '#/components/responses/NotFoundError'
   */
  route.put(
    '/:code',
    jwtMiddleware,
    requireRole('PORT_AUTHORITY_OFFICER', 'ADMIN'),
    validateParams(codeParamSchema),
    validateBody(updateIncidentTypeSchema),
    controller.update
  );

  /**
   * @swagger
   * /api/incident-types/{code}:
   *   delete:
   *     summary: Delete an incident type
   *     tags: [Incident Types]
   *     description: Cannot delete if the incident type has children
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: code
   *         required: true
   *         schema:
   *           type: string
   *           pattern: "^T-INC\\d{3}$"
   *         example: "T-INC001"
   *     responses:
   *       204:
   *         description: Incident type deleted successfully
   *       400:
   *         description: Cannot delete - incident type has children
   *       401:
   *         $ref: '#/components/responses/UnauthorizedError'
   *       404:
   *         $ref: '#/components/responses/NotFoundError'
   */
  route.delete(
    '/:code',
    jwtMiddleware,
    requireRole('PORT_AUTHORITY_OFFICER', 'ADMIN'),
    validateParams(codeParamSchema),
    controller.delete
  );

  app.use('/incident-types', route);
};
