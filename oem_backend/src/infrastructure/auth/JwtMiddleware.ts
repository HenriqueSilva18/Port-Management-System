import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import jwksClient from 'jwks-rsa';
import config from '../../config';
import logger from '../../shared/logger/logger';
import { UnauthorizedError } from '../../shared/errors/UnauthorizedError';

/**
 * User claims extracted from JWT token and backend API
 */
export interface UserClaims {
    userId: string;
    email?: string;
    roles: string[];
    attributes?: Record<string, any>;
    iss: string;
    sub: string;
    exp: number;
    iat: number;
}

/**
 * Extended Express Request with user claims
 */
export interface AuthenticatedRequest extends Request {
    user?: UserClaims;
}

/**
 * JWKS client for fetching public keys from IAM
 */
const client = jwksClient({
    jwksUri: config.auth.iamJwksUri,
    cache: true,
    cacheMaxAge: 600000, // 10 minutes
    rateLimit: true,
    jwksRequestsPerMinute: 10,
});

/**
 * Get signing key from JWKS
 */
const getKey = (header: jwt.JwtHeader, callback: jwt.SigningKeyCallback) => {
    client.getSigningKey(header.kid, (err, key) => {
        if (err) {
            logger.error('Error fetching signing key from JWKS', err);
            return callback(err);
        }
        const signingKey = key?.getPublicKey();
        callback(null, signingKey);
    });
};

/**
 * Fetch user roles from the main backend API
 * This implements inter-module communication via REST API
 */
async function fetchUserRolesFromBackend(token: string): Promise<string[]> {
    try {
        const backendUrl = config.externalServices.masterDataApiUrl || 'http://localhost:5005/api';
        const response = await fetch(`${backendUrl}/users/me`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json',
            },
        });

        if (!response.ok) {
            logger.warn('Failed to fetch user roles from backend', {
                status: response.status,
                statusText: response.statusText,
            });
            return [];
        }

        const userData = await response.json() as { role?: string; roles?: string[] };

        // Extract role from user data (assuming role is a string like "ADMIN", "LOGISTICS_OPERATOR", etc.)
        if (userData.role) {
            return [userData.role];
        }

        // If roles is an array
        if (Array.isArray(userData.roles)) {
            return userData.roles;
        }

        return [];
    } catch (error) {
        logger.error('Error fetching user roles from backend', error instanceof Error ? error : undefined);
        return [];
    }
}

/**
 * JWT Authentication Middleware
 * 
 * Validates JWT tokens using JWKS from IAM and extracts user claims.
 * Fetches user roles from the main backend API (inter-module communication).
 * Returns 401 Unauthorized if token is invalid or absent.
 */
export const jwtAuthMiddleware = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        console.log('DEBUG [JwtMiddleware]: SKIP_AUTH=', process.env.SKIP_AUTH);
        // Allow skipping auth for system tests
        if (process.env.SKIP_AUTH === 'true') {
            req.user = {
                userId: 'system-test-user',
                email: 'test@system.com',
                roles: ['ADMIN'],
                iss: 'system',
                sub: 'system-test-user',
                exp: Date.now() + 3600000,
                iat: Date.now()
            };
            return next();
        }

        const authHeader = req.headers.authorization;

        if (!authHeader) {
            logger.warn('Missing Authorization header', {
                path: req.path,
                method: req.method,
            });
            throw new UnauthorizedError('Missing Authorization header');
        }

        const parts = authHeader.split(' ');
        if (parts.length !== 2 || parts[0] !== 'Bearer') {
            logger.warn('Invalid Authorization header format', {
                path: req.path,
                method: req.method,
            });
            throw new UnauthorizedError('Invalid Authorization header format. Expected: Bearer <token>');
        }

        const token = parts[1];

        jwt.verify(
            token,
            getKey,
            {
                issuer: config.auth.iamIssuer,
                algorithms: ['RS256'],
            },
            async (err, decoded) => {
                if (err) {
                    logger.warn('JWT verification failed', {
                        error: err.message,
                        path: req.path,
                        method: req.method,
                    });

                    if (err.name === 'TokenExpiredError') {
                        return res.status(401).json({
                            error: 'Unauthorized',
                            message: 'Token has expired',
                        });
                    }

                    if (err.name === 'JsonWebTokenError') {
                        return res.status(401).json({
                            error: 'Unauthorized',
                            message: 'Invalid token',
                        });
                    }

                    return res.status(401).json({
                        error: 'Unauthorized',
                        message: 'Token verification failed',
                    });
                }

                const payload = decoded as any;

                // Fetch roles from the main backend API (inter-module communication via REST)
                const roles = await fetchUserRolesFromBackend(token);

                // Fallback to Keycloak realm_access.roles if backend API fails
                const fallbackRoles = payload.realm_access?.roles || payload.roles || [];
                const finalRoles = roles.length > 0 ? roles : fallbackRoles;

                const userClaims: UserClaims = {
                    userId: payload.sub || payload.userId,
                    email: payload.email,
                    roles: finalRoles,
                    attributes: payload.attributes || {},
                    iss: payload.iss,
                    sub: payload.sub,
                    exp: payload.exp,
                    iat: payload.iat,
                };

                req.user = userClaims;

                logger.debug('JWT authentication successful', {
                    userId: userClaims.userId,
                    roles: userClaims.roles,
                    path: req.path,
                    method: req.method,
                });

                next();
            }
        );
    } catch (error) {
        if (error instanceof UnauthorizedError) {
            res.status(401).json({
                error: 'Unauthorized',
                message: error.message,
            });
            return;
        }

        logger.error(
            'Unexpected error in JWT middleware',
            error instanceof Error ? error : undefined,
            {
                path: req.path,
                method: req.method,
            }
        );

        res.status(401).json({
            error: 'Unauthorized',
            message: 'Authentication failed',
        });
    }
};

/**
 * Optional JWT Authentication Middleware
 */
export const optionalJwtAuthMiddleware = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
): Promise<void> => {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
        return next();
    }

    return jwtAuthMiddleware(req, res, next);
};
