import { Request, Response, NextFunction } from 'express';
import logger from '../utils/logger';
import config from '../config';

/**
 * Global error handler middleware
 */
export const errorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  // Log error
  logger.error('Error occurred:', {
    error: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
    body: req.body,
    query: req.query,
    params: req.params,
  });

  // Don't send response if headers already sent
  if (res.headersSent) {
    return next(err);
  }

  // Determine status code
  const statusCode = err.statusCode || err.status || 500;

  // Prepare error response
  const errorResponse: any = {
    success: false,
    error: {
      code: err.code || 'INTERNAL_ERROR',
      message: err.message || 'An unexpected error occurred',
    },
  };

  // Include stack trace in development
  if (config.env === 'development') {
    errorResponse.error.stack = err.stack;
    errorResponse.error.details = err.details;
  }

  // Send error response
  res.status(statusCode).json(errorResponse);
};

/**
 * 404 Not Found handler
 */
export const notFoundHandler = (req: Request, res: Response): void => {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.path} not found`,
    },
  });
};

/**
 * Async error wrapper - wraps async route handlers to catch errors
 */
export const asyncHandler = (fn: Function) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

/**
 * Validation error handler
 */
export const validationErrorHandler = (err: any, req: Request, res: Response, next: NextFunction): void => {
  if (err.name === 'ValidationError' || err.isJoi) {
    res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Validation failed',
        details: err.details || err.message,
      },
    });
    return;
  }
  next(err);
};

/**
 * Database error handler
 */
export const databaseErrorHandler = (err: any, req: Request, res: Response, next: NextFunction): void => {
  // PostgreSQL error codes
  if (err.code) {
    switch (err.code) {
      case '23505': // Unique violation
        res.status(409).json({
          success: false,
          error: {
            code: 'DUPLICATE_ENTRY',
            message: 'A record with this value already exists',
            details: err.detail,
          },
        });
        return;

      case '23503': // Foreign key violation
        res.status(400).json({
          success: false,
          error: {
            code: 'FOREIGN_KEY_VIOLATION',
            message: 'Referenced record does not exist',
            details: err.detail,
          },
        });
        return;

      case '23502': // Not null violation
        res.status(400).json({
          success: false,
          error: {
            code: 'REQUIRED_FIELD_MISSING',
            message: 'Required field is missing',
            details: err.column,
          },
        });
        return;

      case '22P02': // Invalid text representation
        res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_INPUT',
            message: 'Invalid input format',
          },
        });
        return;
    }
  }

  next(err);
};

/**
 * JWT error handler
 */
export const jwtErrorHandler = (err: any, req: Request, res: Response, next: NextFunction): void => {
  if (err.name === 'JsonWebTokenError') {
    res.status(401).json({
      success: false,
      error: {
        code: 'INVALID_TOKEN',
        message: 'Invalid authentication token',
      },
    });
    return;
  }

  if (err.name === 'TokenExpiredError') {
    res.status(401).json({
      success: false,
      error: {
        code: 'TOKEN_EXPIRED',
        message: 'Authentication token has expired',
      },
    });
    return;
  }

  next(err);
};

// Made with Bob