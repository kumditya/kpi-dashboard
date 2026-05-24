import { Response } from 'express';
import { ApiResponse, ErrorResponse } from '../types';

/**
 * Send success response
 */
export const sendSuccess = <T>(
  res: Response,
  data: T,
  statusCode: number = 200,
  meta?: any
): Response => {
  const response: ApiResponse<T> = {
    success: true,
    data,
    ...(meta && { meta }),
  };
  return res.status(statusCode).json(response);
};

/**
 * Send error response
 */
export const sendError = (
  res: Response,
  code: string,
  message: string,
  statusCode: number = 400,
  details?: any
): Response => {
  const response: ErrorResponse = {
    success: false,
    error: {
      code,
      message,
      ...(details && { details }),
    },
  };
  return res.status(statusCode).json(response);
};

/**
 * Send paginated response
 */
export const sendPaginated = <T>(
  res: Response,
  data: T[],
  page: number,
  limit: number,
  total: number
): Response => {
  const totalPages = Math.ceil(total / limit);
  
  return sendSuccess(res, data, 200, {
    page,
    limit,
    total,
    totalPages,
  });
};

/**
 * Common error responses
 */
export const errors = {
  badRequest: (res: Response, message: string = 'Bad request', details?: any) =>
    sendError(res, 'BAD_REQUEST', message, 400, details),

  unauthorized: (res: Response, message: string = 'Unauthorized') =>
    sendError(res, 'UNAUTHORIZED', message, 401),

  forbidden: (res: Response, message: string = 'Forbidden') =>
    sendError(res, 'FORBIDDEN', message, 403),

  notFound: (res: Response, message: string = 'Resource not found') =>
    sendError(res, 'NOT_FOUND', message, 404),

  conflict: (res: Response, message: string = 'Resource already exists') =>
    sendError(res, 'CONFLICT', message, 409),

  validationError: (res: Response, details: any) =>
    sendError(res, 'VALIDATION_ERROR', 'Validation failed', 422, details),

  internalError: (res: Response, message: string = 'Internal server error') =>
    sendError(res, 'INTERNAL_ERROR', message, 500),

  serviceUnavailable: (res: Response, message: string = 'Service unavailable') =>
    sendError(res, 'SERVICE_UNAVAILABLE', message, 503),
};

/**
 * Convenience function for success responses
 */
export const success = <T>(
  res: Response,
  data: T,
  message?: string,
  statusCode: number = 200
): Response => {
  const response: any = {
    success: true,
    data,
  };
  
  if (message) {
    response.message = message;
  }
  
  return res.status(statusCode).json(response);
};

// Made with Bob
