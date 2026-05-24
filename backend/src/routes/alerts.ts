import { Router, Request, Response } from 'express';
import { pool } from '../config/database';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validation';
import { asyncHandler } from '../middleware/errorHandler';
import { success, sendPaginated, errors } from '../utils/response';
import { UserRole, AlertStatus } from '../types';
import { v4 as uuidv4 } from 'uuid';
import Joi from 'joi';
import logger from '../utils/logger';

const router = Router();

// Validation schemas
const createAlertRuleSchema = Joi.object({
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
});

const updateAlertRuleSchema = Joi.object({
  rule_name: Joi.string().optional(),
  description: Joi.string().optional(),
  threshold_value: Joi.number().optional(),
  comparison_operator: Joi.string().valid('>', '<', '>=', '<=', '==').optional(),
  notification_channels: Joi.array().items(Joi.string().valid('EMAIL', 'SLACK', 'SMS')).optional(),
  recipient_emails: Joi.array().items(Joi.string().email()).optional(),
  slack_webhook_url: Joi.string().uri().optional(),
  sms_phone_numbers: Joi.array().items(Joi.string()).optional(),
  is_enabled: Joi.boolean().optional(),
  check_frequency_minutes: Joi.number().integer().min(1).optional(),
}).min(1);

/**
 * @route   GET /api/v1/alerts/rules
 * @desc    Get all alert rules
 * @access  Private (Admin, Manager)
 */
router.get(
  '/rules',
  authenticate,
  authorize(UserRole.ADMIN, UserRole.MANAGER),
  asyncHandler(async (req: Request, res: Response) => {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 50;
    const offset = (page - 1) * limit;

    try {
      // Get total count
      const countResult = await pool.query('SELECT COUNT(*) as total FROM alert_rules');
      const total = parseInt(countResult.rows[0].total);

      // Get alert rules
      const result = await pool.query(
        `SELECT * FROM alert_rules
         ORDER BY created_at DESC
         LIMIT $1 OFFSET $2`,
        [limit, offset]
      );

      logger.info('Alert rules retrieved', { count: result.rows.length, total });

      sendPaginated(res, result.rows, page, limit, total);
    } catch (error: any) {
      logger.error('Failed to retrieve alert rules', { error: error.message });
      errors.internalError(res, 'Failed to retrieve alert rules');
    }
  })
);

/**
 * @route   GET /api/v1/alerts/rules/:id
 * @desc    Get alert rule by ID
 * @access  Private (Admin, Manager)
 */
router.get(
  '/rules/:id',
  authenticate,
  authorize(UserRole.ADMIN, UserRole.MANAGER),
  asyncHandler(async (req: Request, res: Response) => {
    const ruleId = req.params.id;

    try {
      const result = await pool.query(
        'SELECT * FROM alert_rules WHERE alert_rule_id = $1',
        [ruleId]
      );

      if (result.rows.length === 0) {
        errors.notFound(res, `Alert rule ${ruleId} not found`);
        return;
      }

      logger.info('Alert rule retrieved', { alert_rule_id: ruleId });

      success(res, result.rows[0], 'Alert rule retrieved successfully');
    } catch (error: any) {
      logger.error('Failed to retrieve alert rule', { alert_rule_id: ruleId, error: error.message });
      errors.internalError(res, 'Failed to retrieve alert rule');
    }
  })
);

/**
 * @route   POST /api/v1/alerts/rules
 * @desc    Create new alert rule
 * @access  Private (Admin, Manager)
 */
router.post(
  '/rules',
  authenticate,
  authorize(UserRole.ADMIN, UserRole.MANAGER),
  validate(createAlertRuleSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const ruleData = req.body;
    const alertRuleId = uuidv4();

    try {
      const result = await pool.query(
        `INSERT INTO alert_rules (
          alert_rule_id, rule_name, description, metric_type, threshold_value,
          comparison_operator, department_id, notification_channels, recipient_emails,
          slack_webhook_url, sms_phone_numbers, is_enabled, check_frequency_minutes,
          created_by, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, NOW(), NOW())
        RETURNING *`,
        [
          alertRuleId,
          ruleData.rule_name,
          ruleData.description,
          ruleData.metric_type,
          ruleData.threshold_value,
          ruleData.comparison_operator,
          ruleData.department_id,
          ruleData.notification_channels,
          ruleData.recipient_emails,
          ruleData.slack_webhook_url,
          ruleData.sms_phone_numbers,
          ruleData.is_enabled,
          ruleData.check_frequency_minutes,
          req.user?.username,
        ]
      );

      logger.info('Alert rule created', {
        alert_rule_id: alertRuleId,
        rule_name: ruleData.rule_name,
        created_by: req.user?.username,
      });

      success(res, result.rows[0], 'Alert rule created successfully', 201);
    } catch (error: any) {
      logger.error('Failed to create alert rule', { error: error.message });
      errors.internalError(res, 'Failed to create alert rule');
    }
  })
);

/**
 * @route   PUT /api/v1/alerts/rules/:id
 * @desc    Update alert rule
 * @access  Private (Admin, Manager)
 */
router.put(
  '/rules/:id',
  authenticate,
  authorize(UserRole.ADMIN, UserRole.MANAGER),
  validate(updateAlertRuleSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const ruleId = req.params.id;
    const updateData = req.body;

    try {
      const updates: string[] = [];
      const params: any[] = [];
      let paramIndex = 1;

      Object.keys(updateData).forEach((key) => {
        updates.push(`${key} = $${paramIndex}`);
        params.push(updateData[key]);
        paramIndex++;
      });

      updates.push(`updated_at = NOW()`);
      params.push(ruleId);

      const result = await pool.query(
        `UPDATE alert_rules 
         SET ${updates.join(', ')}
         WHERE alert_rule_id = $${paramIndex}
         RETURNING *`,
        params
      );

      if (result.rows.length === 0) {
        errors.notFound(res, `Alert rule ${ruleId} not found`);
        return;
      }

      logger.info('Alert rule updated', {
        alert_rule_id: ruleId,
        updated_by: req.user?.username,
      });

      success(res, result.rows[0], 'Alert rule updated successfully');
    } catch (error: any) {
      logger.error('Failed to update alert rule', { alert_rule_id: ruleId, error: error.message });
      errors.internalError(res, 'Failed to update alert rule');
    }
  })
);

/**
 * @route   DELETE /api/v1/alerts/rules/:id
 * @desc    Delete alert rule
 * @access  Private (Admin only)
 */
router.delete(
  '/rules/:id',
  authenticate,
  authorize(UserRole.ADMIN),
  asyncHandler(async (req: Request, res: Response) => {
    const ruleId = req.params.id;

    try {
      const result = await pool.query(
        'DELETE FROM alert_rules WHERE alert_rule_id = $1 RETURNING alert_rule_id',
        [ruleId]
      );

      if (result.rows.length === 0) {
        errors.notFound(res, `Alert rule ${ruleId} not found`);
        return;
      }

      logger.info('Alert rule deleted', {
        alert_rule_id: ruleId,
        deleted_by: req.user?.username,
      });

      success(res, null, 'Alert rule deleted successfully');
    } catch (error: any) {
      logger.error('Failed to delete alert rule', { alert_rule_id: ruleId, error: error.message });
      errors.internalError(res, 'Failed to delete alert rule');
    }
  })
);

/**
 * @route   GET /api/v1/alerts/history
 * @desc    Get alert history
 * @access  Private (Admin, Manager)
 */
router.get(
  '/history',
  authenticate,
  authorize(UserRole.ADMIN, UserRole.MANAGER),
  asyncHandler(async (req: Request, res: Response) => {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 50;
    const offset = (page - 1) * limit;
    const status = req.query.status as string;

    try {
      let query = 'SELECT COUNT(*) as total FROM alert_history';
      let params: any[] = [];

      if (status) {
        query += ' WHERE status = $1';
        params.push(status);
      }

      const countResult = await pool.query(query, params);
      const total = parseInt(countResult.rows[0].total);

      // Get alert history
      query = `SELECT ah.*, ar.rule_name 
               FROM alert_history ah
               LEFT JOIN alert_rules ar ON ah.alert_rule_id = ar.alert_rule_id`;

      if (status) {
        query += ' WHERE ah.status = $1';
      }

      query += ` ORDER BY ah.triggered_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
      params.push(limit, offset);

      const result = await pool.query(query, params);

      logger.info('Alert history retrieved', { count: result.rows.length, total, status });

      sendPaginated(res, result.rows, page, limit, total);
    } catch (error: any) {
      logger.error('Failed to retrieve alert history', { error: error.message });
      errors.internalError(res, 'Failed to retrieve alert history');
    }
  })
);

/**
 * @route   POST /api/v1/alerts/history/:id/resolve
 * @desc    Resolve alert
 * @access  Private (Admin, Manager)
 */
router.post(
  '/history/:id/resolve',
  authenticate,
  authorize(UserRole.ADMIN, UserRole.MANAGER),
  asyncHandler(async (req: Request, res: Response) => {
    const alertId = req.params.id;

    try {
      const result = await pool.query(
        `UPDATE alert_history 
         SET status = $1, resolved_at = NOW()
         WHERE alert_id = $2
         RETURNING *`,
        [AlertStatus.RESOLVED, alertId]
      );

      if (result.rows.length === 0) {
        errors.notFound(res, `Alert ${alertId} not found`);
        return;
      }

      logger.info('Alert resolved', {
        alert_id: alertId,
        resolved_by: req.user?.username,
      });

      success(res, result.rows[0], 'Alert resolved successfully');
    } catch (error: any) {
      logger.error('Failed to resolve alert', { alert_id: alertId, error: error.message });
      errors.internalError(res, 'Failed to resolve alert');
    }
  })
);

/**
 * @route   POST /api/v1/alerts/history/:id/snooze
 * @desc    Snooze alert
 * @access  Private (Admin, Manager)
 */
router.post(
  '/history/:id/snooze',
  authenticate,
  authorize(UserRole.ADMIN, UserRole.MANAGER),
  asyncHandler(async (req: Request, res: Response) => {
    const alertId = req.params.id;
    const { minutes } = req.body;

    if (!minutes || minutes < 1) {
      errors.badRequest(res, 'Snooze duration in minutes is required');
      return;
    }

    try {
      const snoozeUntil = new Date();
      snoozeUntil.setMinutes(snoozeUntil.getMinutes() + minutes);

      const result = await pool.query(
        `UPDATE alert_history 
         SET status = $1, snoozed_until = $2
         WHERE alert_id = $3
         RETURNING *`,
        [AlertStatus.SNOOZED, snoozeUntil, alertId]
      );

      if (result.rows.length === 0) {
        errors.notFound(res, `Alert ${alertId} not found`);
        return;
      }

      logger.info('Alert snoozed', {
        alert_id: alertId,
        snoozed_until: snoozeUntil,
        snoozed_by: req.user?.username,
      });

      success(res, result.rows[0], 'Alert snoozed successfully');
    } catch (error: any) {
      logger.error('Failed to snooze alert', { alert_id: alertId, error: error.message });
      errors.internalError(res, 'Failed to snooze alert');
    }
  })
);

/**
 * @route   GET /api/v1/alerts/active
 * @desc    Get active alerts
 * @access  Private
 */
router.get(
  '/active',
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    try {
      const result = await pool.query(
        `SELECT ah.*, ar.rule_name 
         FROM alert_history ah
         LEFT JOIN alert_rules ar ON ah.alert_rule_id = ar.alert_rule_id
         WHERE ah.status = $1
         ORDER BY ah.triggered_at DESC
         LIMIT 100`,
        [AlertStatus.TRIGGERED]
      );

      logger.info('Active alerts retrieved', { count: result.rows.length });

      success(res, result.rows, 'Active alerts retrieved successfully');
    } catch (error: any) {
      logger.error('Failed to retrieve active alerts', { error: error.message });
      errors.internalError(res, 'Failed to retrieve active alerts');
    }
  })
);

export default router;

// Made with Bob
