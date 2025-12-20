import { Router } from 'express';
import { GDPRController } from '../controllers/GDPRController';
import { GDPRService } from '../../application/services/GDPRService';
import { GDPRRequestRepository } from '../../infrastructure/persistence/mongoose/repositories/GDPRRequestRepository';
import { jwtAuthMiddleware } from '../../infrastructure/auth/JwtMiddleware'; // Assuming auth middleware
import logger from '../../shared/logger/logger';

export default (app: Router) => {
    const route = Router();

    // Dependency Injection (Manual for now, should use DI container in full implementation)
    const gdprRepo = new GDPRRequestRepository();
    const gdprService = new GDPRService(gdprRepo, logger);
    const controller = new GDPRController(gdprService);

    app.use('/gdpr', route);

    /**
     * @route   GET /api/gdpr/export
     * @desc    Export personal data
     * @access  Private
     */
    route.get(
        '/export',
        jwtAuthMiddleware,
        controller.exportData
    );

    /**
     * @route   POST /api/gdpr/request
     * @desc    Submit GDPR request (Rectification/Deletion)
     * @access  Private
     */
    route.post(
        '/request',
        jwtAuthMiddleware,
        controller.submitRequest
    );

    /**
     * @route   GET /api/gdpr/requests
     * @desc    Get user GDPR requests history
     * @access  Private
     */
    route.get(
        '/requests',
        jwtAuthMiddleware,
        controller.getRequests
    );
};
