import { Request, Response, NextFunction } from 'express';
import { GDPRService } from '../../application/services/GDPRService';
import { GDPRRequestType } from '../../domain/entities/GDPRRequest';

export class GDPRController {
    constructor(private gdprService: GDPRService) { }

    /**
     * Export user data
     * GET /api/gdpr/export
     */
    exportData = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const userId = (req as any).user?.sub || (req as any).user?.id; // Adjust based on JWT
            if (!userId) {
                res.status(401).json({ error: 'Unauthorized' });
                return;
            }

            const data = await this.gdprService.exportUserData(userId);

            // Return as downloadable JSON
            res.setHeader('Content-Type', 'application/json');
            res.setHeader('Content-Disposition', `attachment; filename=user-data-${userId}.json`);
            res.status(200).send(JSON.stringify(data, null, 2));
        } catch (error) {
            next(error);
        }
    };

    /**
     * Submit GDPR request
     * POST /api/gdpr/request
     */
    submitRequest = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const userId = (req as any).user?.sub || (req as any).user?.id;
            if (!userId) {
                res.status(401).json({ error: 'Unauthorized' });
                return;
            }

            const { type, data } = req.body;

            // Validate Type
            if (!Object.values(GDPRRequestType).includes(type)) {
                res.status(400).json({ error: 'Invalid request type' });
                return;
            }

            const request = await this.gdprService.createRequest(userId, type, data);
            res.status(201).json(request);
        } catch (error) {
            next(error);
        }
    };

    getRequests = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const userId = (req as any).user?.sub || (req as any).user?.id;
            if (!userId) {
                res.status(401).json({ error: 'Unauthorized' });
                return;
            }

            const requests = await this.gdprService.findRequestsByUserId(userId);
            res.status(200).json(requests);
        } catch (error) {
            next(error);
        }
    };
}

