import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import jwksClient from 'jwks-rsa';
import config from '../../config';
import logger from '../../shared/logger/logger';
import { UnauthorizedError } from '../../shared/errors/UnauthorizedError';

/**
 * User claims extracted from JWT token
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
 * JWT Authentication Middleware
 * 
 * Validates JWT tokens using JWKS from IAM and extracts user claims.
 * Returns 401 Unauthorized if token is invalid or absent.
 * 
 * @param req - Express request
 * @param res - Express response
 * @param next - Express next function
 */
export const jwtAuthMiddleware = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // Extract token from Authorization header
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      logger.warn('Missing Authorization header', {
        path: req.path,
        method: req.method,
      });
      throw new UnauthorizedError('Missing Authorization header');
    }

    // Check Bearer token format
    const parts = authHeader.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      logger.warn('Invalid Authorization header format', {
        path: req.path,
        method: req.method,
      });
      throw new UnauthorizedError('Invalid Authorization header format. Expected: Bearer <token>');
    }

    const token = parts[1];

    // Verify token using JWKS
    jwt.verify(
      token,
      getKey,
      {
        issuer: config.auth.iamIssuer,
        algorithms: ['RS256'],
      },
      (err, decoded) => {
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

        // Extract user claims from decoded token
        const payload = decoded as any;
        
        const userClaims: UserClaims = {
          userId: payload.sub || payload.userId,
          email: payload.email,
          roles: payload.roles || [],
          attributes: payload.attributes || {},
          iss: payload.iss,
          sub: payload.sub,
          exp: payload.exp,
          iat: payload.iat,
        };

        // Attach user claims to request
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
 * 
 * Similar to jwtAuthMiddleware but doesn't fail if token is absent.
 * Useful for endpoints that support both authenticated and anonymous access.
 */
export const optionalJwtAuthMiddleware = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const authHeader = req.headers.authorization;

  // If no auth header, continue without authentication
  if (!authHeader) {
    return next();
  }

  // If auth header exists, validate it
  return jwtAuthMiddleware(req, res, next);
};
