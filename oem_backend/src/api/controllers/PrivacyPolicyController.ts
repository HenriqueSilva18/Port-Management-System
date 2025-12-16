/**
 * Privacy Policy Controller
 * Handles HTTP requests for privacy policy management
 */

import { Request, Response, NextFunction } from 'express';
import { PrivacyPolicyService } from '../../application/services/PrivacyPolicyService';
import { CreatePolicyDTO, AcceptPolicyDTO } from '../../application/dtos/PrivacyPolicyDTO';

export class PrivacyPolicyController {
    constructor(private readonly policyService: PrivacyPolicyService) { }

    /**
     * Get the current active privacy policy
     * GET /api/privacy-policy/current
     */
    getCurrentPolicy = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const policy = await this.policyService.getCurrentPolicy();

            if (!policy) {
                res.status(404).json({ error: 'No active privacy policy found' });
                return;
            }

            res.status(200).json(policy);
        } catch (error) {
            next(error);
        }
    };

    /**
     * Get all privacy policy versions
     * GET /api/privacy-policy/history
     */
    getPolicyHistory = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const policies = await this.policyService.getPolicyHistory();
            res.status(200).json(policies);
        } catch (error) {
            next(error);
        }
    };

    /**
     * Check if current user needs to accept the latest policy
     * GET /api/privacy-policy/acceptance-status
     */
    getAcceptanceStatus = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const userId = this.getUserIdFromRequest(req);

            if (!userId) {
                res.status(401).json({ error: 'Unable to identify current user' });
                return;
            }

            const status = await this.policyService.getAcceptanceStatus(userId);
            res.status(200).json(status);
        } catch (error) {
            next(error);
        }
    };

    /**
     * Accept the current privacy policy
     * POST /api/privacy-policy/accept
     */
    acceptPolicy = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const userId = this.getUserIdFromRequest(req);

            if (!userId) {
                res.status(401).json({ error: 'Unable to identify current user' });
                return;
            }

            const dto: AcceptPolicyDTO = req.body;
            const ipAddress = req.ip || req.connection.remoteAddress || 'Unknown';

            const acceptance = await this.policyService.acceptPolicy(userId, dto.policyVersionId, ipAddress);
            res.status(200).json(acceptance);
        } catch (error) {
            next(error);
        }
    };

    /**
     * Create a new privacy policy version (Admin only)
     * POST /api/privacy-policy
     */
    createPolicy = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const adminId = this.getUserIdFromRequest(req);

            if (!adminId) {
                res.status(401).json({ error: 'Unable to identify current user' });
                return;
            }

            const dto: CreatePolicyDTO = req.body;
            const newPolicy = await this.policyService.createPolicy(dto, adminId);
            res.status(201).json(newPolicy);
        } catch (error) {
            next(error);
        }
    };

    /**
     * Get acceptance statistics for a policy version (Admin only)
     * GET /api/privacy-policy/:policyVersionId/stats
     */
    getAcceptanceStats = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const { policyVersionId } = req.params;
            const count = await this.policyService.getAcceptanceCount(policyVersionId);

            res.status(200).json({ policyVersionId, acceptanceCount: count });
        } catch (error) {
            next(error);
        }
    };

    /**
     * Extract user ID from request (set by JWT middleware)
     */
    private getUserIdFromRequest(req: Request): string | null {
        // The JWT middleware should set the user on the request
        const user = (req as any).user;

        if (!user) {
            return null;
        }

        // Try to get user ID from common JWT claim locations
        return user.sub || user.id || user.userId || null;
    }
}
