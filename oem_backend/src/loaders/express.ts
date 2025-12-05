import express from 'express';
import bodyParser from 'body-parser';
import cors from 'cors';
import swaggerUi from 'swagger-ui-express';
import config from '../config';
import routes from '../api';
import { swaggerSpec } from '../api/swagger/swagger.config';
import { requestLogger } from '../api/middlewares/requestLogger';
import { errorHandler } from '../api/middlewares/errorHandler';
import logger from '../shared/logger/logger';

export default async ({ app }: { app: express.Application }) => {
    /**
     * @openapi
     * /health:
     *   get:
     *     tags:
     *       - Health
     *     summary: Health check endpoint
     *     description: Returns the health status of the OEM Backend service
     *     security: []
     *     responses:
     *       200:
     *         description: Service is healthy
     *         content:
     *           application/json:
     *             schema:
     *               type: object
     *               properties:
     *                 status:
     *                   type: string
     *                   example: ok
     *                 timestamp:
     *                   type: string
     *                   format: date-time
     *                 version:
     *                   type: string
     *                   example: 1.0.0
     *                 service:
     *                   type: string
     *                   example: OEM Backend
     */
    app.get('/health', (req, res) => {
        res.status(200).json({
            status: 'ok',
            timestamp: new Date().toISOString(),
            version: '1.0.0',
            service: 'OEM Backend'
        });
    });

    // Status endpoint (legacy)
    app.get('/status', (req, res) => {
        res.status(200).end();
    });

    // Trust proxy
    app.enable('trust proxy');

    // CORS configuration
    app.use(cors({
        origin: '*', // Allow all origins in development
        credentials: true
    }));

    // Body parser
    app.use(bodyParser.json());
    app.use(bodyParser.urlencoded({ extended: true }));

    // Request logger middleware (log all incoming requests)
    app.use(requestLogger);

    // Swagger documentation
    app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
        customCss: '.swagger-ui .topbar { display: none }',
        customSiteTitle: 'OEM Backend API Documentation'
    }));

    logger.info('Swagger documentation available at /api-docs');

    // API routes
    app.use(config.api.prefix, routes());

    // Error handler middleware (must be last)
    app.use(errorHandler);

    logger.info('Express middlewares and routes loaded successfully');
};