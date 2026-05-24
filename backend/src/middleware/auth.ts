import { Request, Response, NextFunction } from 'express';
import { authService } from '../services/authService';
import { JWTPayload, UserRole } from '../types';
import { errors } from '../utils/response';
import logger from '../utils/logger';

// Extend Express Request to include user
declare global {
  namespace Express {
    interface Request {
      user?: JWTPayload;
    }
  }
}

/**
 * Middleware to verify JWT token
 */
export const authenticate = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      errors.unauthorized(res, 'No token provided');
      return;
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix

    try {
      const decoded = authService.verifyAccessToken(token);
      req.user = decoded;
      next();
    } catch (error) {
      errors.unauthorized(res, 'Invalid or expired token');
      return;
    }
  } catch (error) {
    logger.error('Authentication error:', error);
    errors.internalError(res, 'Authentication failed');
  }
};

/**
 * Middleware to check if user has required role
 */
export const authorize = (...allowedRoles: UserRole[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      errors.unauthorized(res, 'Authentication required');
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      errors.forbidden(res, 'Insufficient permissions');
      return;
    }

    next();
  };
};

/**
 * Middleware to check if user belongs to specific department
 */
export const authorizeDepartment = (req: Request, res: Response, next: NextFunction): void => {
  if (!req.user) {
    errors.unauthorized(res, 'Authentication required');
    return;
  }

  const departmentId = req.params.departmentId || req.query.department_id || req.body.department_id;

  // Admins and Managers can access all departments
  if (req.user.role === UserRole.ADMIN || req.user.role === UserRole.MANAGER) {
    next();
    return;
  }

  // Department heads can only access their own department
  if (req.user.role === UserRole.DEPARTMENT_HEAD) {
    if (req.user.department_id !== departmentId) {
      errors.forbidden(res, 'Access denied to this department');
      return;
    }
  }

  next();
};

/**
 * Optional authentication - adds user to request if token is valid, but doesn't require it
 */
export const optionalAuth = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      try {
        const decoded = authService.verifyAccessToken(token);
        req.user = decoded;
      } catch (error) {
        // Token invalid, but that's okay for optional auth
        logger.debug('Optional auth: Invalid token provided');
      }
    }

    next();
  } catch (error) {
    logger.error('Optional authentication error:', error);
    next(); // Continue even if there's an error
  }
};

// Made with Bob