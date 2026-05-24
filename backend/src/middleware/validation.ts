import { Request, Response, NextFunction } from 'express';
import Joi from 'joi';
import { errors } from '../utils/response';

/**
 * Validation middleware factory
 */
export const validate = (schema: Joi.ObjectSchema) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const errorDetails = error.details.map((detail) => ({
        field: detail.path.join('.'),
        message: detail.message,
      }));

      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Validation failed',
          details: errorDetails,
        },
      });
      return;
    }

    // Replace request body with validated value
    req.body = value;
    next();
  };
};

/**
 * Validate query parameters
 */
export const validateQuery = (schema: Joi.ObjectSchema) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const { error, value } = schema.validate(req.query, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const errorDetails = error.details.map((detail) => ({
        field: detail.path.join('.'),
        message: detail.message,
      }));

      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Query validation failed',
          details: errorDetails,
        },
      });
      return;
    }

    req.query = value;
    next();
  };
};

/**
 * Validate route parameters
 */
export const validateParams = (schema: Joi.ObjectSchema) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const { error, value } = schema.validate(req.params, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const errorDetails = error.details.map((detail) => ({
        field: detail.path.join('.'),
        message: detail.message,
      }));

      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Parameter validation failed',
          details: errorDetails,
        },
      });
      return;
    }

    req.params = value;
    next();
  };
};

// Common validation schemas
export const schemas = {
  // Date range validation
  dateRange: Joi.object({
    from: Joi.date().iso().required(),
    to: Joi.date().iso().min(Joi.ref('from')).required(),
  }),

  // Pagination validation
  pagination: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(1000).default(50),
    sort: Joi.string().optional(),
    order: Joi.string().valid('asc', 'desc').default('desc'),
  }),

  // ID validation
  id: Joi.object({
    id: Joi.string().required(),
  }),

  // Order creation validation
  createOrder: Joi.object({
    order_id: Joi.string().required(),
    order_date: Joi.date().iso().required(),
    department_id: Joi.string().required(),
    status: Joi.string().valid('SUCCESS', 'FALLOUT').required(),
    fallout_reason: Joi.string().when('status', {
      is: 'FALLOUT',
      then: Joi.required(),
      otherwise: Joi.optional(),
    }),
    fallout_code: Joi.string().optional(),
    processing_time_ms: Joi.number().integer().min(0).optional(),
    customer_id: Joi.string().optional(),
    order_value: Joi.number().min(0).optional(),
    metadata: Joi.object().optional(),
  }),

  // Login validation
  login: Joi.object({
    username: Joi.string().required(),
    password: Joi.string().required(),
  }),

  // User registration validation
  register: Joi.object({
    username: Joi.string().alphanum().min(3).max(30).required(),
    email: Joi.string().email().required(),
    password: Joi.string().min(8).required(),
    full_name: Joi.string().optional(),
    role: Joi.string().valid('ADMIN', 'MANAGER', 'DEPARTMENT_HEAD', 'VIEWER').optional(),
    department_id: Joi.string().optional(),
  }),

  // Department creation validation
  createDepartment: Joi.object({
    department_id: Joi.string().required(),
    department_name: Joi.string().required(),
    description: Joi.string().optional(),
    manager_email: Joi.string().email().optional(),
  }),

  // Department update validation
  updateDepartment: Joi.object({
    department_name: Joi.string().optional(),
    description: Joi.string().optional(),
    manager_email: Joi.string().email().optional(),
    is_active: Joi.boolean().optional(),
  }).min(1),

  // Alert rule creation validation
  createAlertRule: Joi.object({
    rule_name: Joi.string().required(),
    description: Joi.string().optional(),
    metric_type: Joi.string().required(),
    threshold_value: Joi.number().required(),
    comparison_operator: Joi.string().valid('>', '<', '>=', '<=', '==').required(),
    department_id: Joi.string().optional(),
    notification_channels: Joi.array().items(Joi.string().valid('EMAIL', 'SLACK', 'SMS')).required(),
    recipient_emails: Joi.array().items(Joi.string().email()).optional(),
    slack_webhook_url: Joi.string().uri().optional(),
    sms_phone_numbers: Joi.array().items(Joi.string()).optional(),
    is_enabled: Joi.boolean().default(true),
    check_frequency_minutes: Joi.number().integer().min(1).default(60),
  }),
};

// Made with Bob