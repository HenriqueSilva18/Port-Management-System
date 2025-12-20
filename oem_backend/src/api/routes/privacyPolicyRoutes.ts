/**
 * Privacy Policy Routes
 * Defines REST API endpoints for privacy policy management
 */

import { Router } from 'express';
import Joi from 'joi';
import { PrivacyPolicyController } from '../controllers/PrivacyPolicyController';
import { PrivacyPolicyService } from '../../application/services/PrivacyPolicyService';
import { PrivacyPolicyRepository } from '../../infrastructure/persistence/mongoose/repositories/PrivacyPolicyRepository';
import { validateBody, validateParams } from '../middlewares/validator';
import { jwtAuthMiddleware as jwtMiddleware } from '../../infrastructure/auth/JwtMiddleware';
import { requireRole } from '../../infrastructure/auth/RbacMiddleware';
import logger from '../../shared/logger/logger';

// Validation schemas
const createPolicySchema = Joi.object({
    version: Joi.string().max(50).required(),
    title: Joi.string().max(500).required(),
    content: Joi.string().required(),
    effectiveDate: Joi.string().isoDate().required()
});

const acceptPolicySchema = Joi.object({
    policyVersionId: Joi.string().pattern(/^PP\d{7}$/).required()
});

const policyVersionIdParamSchema = Joi.object({
    policyVersionId: Joi.string().pattern(/^PP\d{7}$/).required()
});

export default (app: Router) => {
    const route = Router();

    // Initialize dependencies
    const policyRepo = new PrivacyPolicyRepository();
    const policyService = new PrivacyPolicyService(policyRepo, logger);
    const controller = new PrivacyPolicyController(policyService);

    /**
     * @route   GET /api/privacy-policy/current
     * @desc    Get the current active privacy policy
     * @access  Public (no auth required)
     */
    route.get('/current', controller.getCurrentPolicy);

    /**
     * @route   GET /api/privacy-policy/history
     * @desc    Get all privacy policy versions
     * @access  Public (no auth required)
     */
    route.get('/history', controller.getPolicyHistory);

    /**
     * @route   GET /api/privacy-policy/acceptance-status
     * @desc    Check if current user needs to accept the latest policy
     * @access  Private (authenticated users)
     */
    route.get(
        '/acceptance-status',
        jwtMiddleware,
        controller.getAcceptanceStatus
    );

    /**
     * @route   POST /api/privacy-policy/accept
     * @desc    Accept the current privacy policy
     * @access  Private (authenticated users)
     */
    route.post(
        '/accept',
        jwtMiddleware,
        validateBody(acceptPolicySchema),
        controller.acceptPolicy
    );

    /**
     * @route   POST /api/privacy-policy
     * @desc    Create a new privacy policy version
     * @access  Private (ADMIN only)
     */
    route.post(
        '/',
        jwtMiddleware,
        requireRole('ADMIN'),
        validateBody(createPolicySchema),
        controller.createPolicy
    );

    /**
     * @route   GET /api/privacy-policy/:policyVersionId/stats
     * @desc    Get acceptance statistics for a policy version
     * @access  Private (ADMIN only)
     */
    route.get(
        '/:policyVersionId/stats',
        jwtMiddleware,
        requireRole('ADMIN'),
        validateParams(policyVersionIdParamSchema),
        controller.getAcceptanceStats
    );

    app.use('/privacy-policy', route);
};
