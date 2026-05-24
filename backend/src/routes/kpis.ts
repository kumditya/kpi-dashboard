import { Router, Request, Response } from 'express';
import { kpiService } from '../services/kpiService';
import { authenticate, authorizeDepartment } from '../middleware/auth';
import { validateQuery } from '../middleware/validation';
import { asyncHandler } from '../middleware/errorHandler';
import { success, errors } from '../utils/response';
import { UserRole } from '../types';
import Joi from 'joi';
import logger from '../utils/logger';

const router = Router();

// Query validation schemas
const dateRangeSchema = Joi.object({
  from: Joi.date().iso().required(),
  to: Joi.date().iso().min(Joi.ref('from')).required(),
});

const trendsQuerySchema = Joi.object({
  from: Joi.date().iso().required(),
  to: Joi.date().iso().min(Joi.ref('from')).required(),
  period: Joi.string().valid('7d', '30d', '90d', 'custom').default('7d'),
});

const falloutReasonsSchema = Joi.object({
  from: Joi.date().iso().required(),
  to: Joi.date().iso().min(Joi.ref('from')).required(),
  department_id: Joi.string().optional(),
  limit: Joi.number().integer().min(1).max(50).default(10),
});

/**
 * @route   GET /api/v1/kpis/daily-summary
 * @desc    Get daily KPI summary
 * @access  Private
 */
router.get(
  '/daily-summary',
  authenticate,
  validateQuery(dateRangeSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const { from, to } = req.query as any;

    try {
      const summary = await kpiService.getDailySummary(from, to);

      logger.info('Daily KPI summary retrieved', { from, to, user: req.user?.username });

      success(res, summary, 'Daily KPI summary retrieved successfully');
    } catch (error: any) {
      logger.error('Failed to retrieve daily KPI summary', { error: error.message });
      errors.internalError(res, 'Failed to retrieve daily KPI summary');
    }
  })
);

/**
 * @route   GET /api/v1/kpis/trends
 * @desc    Get KPI trends over time
 * @access  Private
 */
router.get(
  '/trends',
  authenticate,
  validateQuery(trendsQuerySchema),
  asyncHandler(async (req: Request, res: Response) => {
    const { from, to, period } = req.query as any;

    try {
      const trends = await kpiService.getTrends(from, to);

      logger.info('KPI trends retrieved', {
        from,
        to,
        period,
        data_points: trends.length,
        user: req.user?.username,
      });

      success(res, { period, data: trends }, 'KPI trends retrieved successfully');
    } catch (error: any) {
      logger.error('Failed to retrieve KPI trends', { error: error.message });
      errors.internalError(res, 'Failed to retrieve KPI trends');
    }
  })
);

/**
 * @route   GET /api/v1/kpis/departments
 * @desc    Get department-wise fallout breakdown
 * @access  Private
 */
router.get(
  '/departments',
  authenticate,
  validateQuery(dateRangeSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const { from, to } = req.query as any;

    try {
      const departmentFallouts = await kpiService.getDepartmentFallouts(from, to);

      // Filter for department heads
      let filteredData = departmentFallouts;
      if (req.user?.role === UserRole.DEPARTMENT_HEAD && req.user.department_id) {
        filteredData = departmentFallouts.filter(
          (dept) => dept.department_id === req.user?.department_id
        );
      }

      logger.info('Department fallouts retrieved', {
        from,
        to,
        count: filteredData.length,
        user: req.user?.username,
      });

      success(res, filteredData, 'Department fallouts retrieved successfully');
    } catch (error: any) {
      logger.error('Failed to retrieve department fallouts', { error: error.message });
      errors.internalError(res, 'Failed to retrieve department fallouts');
    }
  })
);

/**
 * @route   GET /api/v1/kpis/fallout-reasons
 * @desc    Get top fallout reasons
 * @access  Private
 */
router.get(
  '/fallout-reasons',
  authenticate,
  validateQuery(falloutReasonsSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const { from, to, department_id, limit } = req.query as any;

    // Department heads can only see their department's data
    let deptId = department_id;
    if (req.user?.role === UserRole.DEPARTMENT_HEAD && req.user.department_id) {
      deptId = req.user.department_id;
    }

    try {
      const falloutReasons = await kpiService.getFalloutReasons(
        from,
        to,
        deptId,
        limit || 10
      );

      logger.info('Fallout reasons retrieved', {
        from,
        to,
        department_id: deptId,
        count: falloutReasons.length,
        user: req.user?.username,
      });

      success(res, falloutReasons, 'Fallout reasons retrieved successfully');
    } catch (error: any) {
      logger.error('Failed to retrieve fallout reasons', { error: error.message });
      errors.internalError(res, 'Failed to retrieve fallout reasons');
    }
  })
);

/**
 * @route   POST /api/v1/kpis/aggregate
 * @desc    Trigger daily KPI aggregation (Admin only)
 * @access  Private (Admin)
 */
router.post(
  '/aggregate',
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    if (req.user?.role !== UserRole.ADMIN) {
      errors.forbidden(res, 'Only admins can trigger aggregation');
      return;
    }

    const { date } = req.body;

    if (!date) {
      errors.badRequest(res, 'Date is required');
      return;
    }

    try {
      await kpiService.aggregateDailyKPIs(date);

      logger.info('Daily KPI aggregation triggered', { date, user: req.user?.username });

      success(res, null, 'Daily KPI aggregation completed successfully');
    } catch (error: any) {
      logger.error('Daily KPI aggregation failed', { date, error: error.message });
      errors.internalError(res, 'Daily KPI aggregation failed');
    }
  })
);

/**
 * @route   GET /api/v1/kpis/comparison
 * @desc    Compare KPIs between two periods
 * @access  Private
 */
router.get(
  '/comparison',
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    const { period1_from, period1_to, period2_from, period2_to } = req.query as any;

    if (!period1_from || !period1_to || !period2_from || !period2_to) {
      errors.badRequest(res, 'All period dates are required');
      return;
    }

    try {
      const comparison = await kpiService.getKPIComparison(
        period1_from,
        period1_to,
        period2_from,
        period2_to
      );

      logger.info('KPI comparison retrieved', {
        period1: `${period1_from} to ${period1_to}`,
        period2: `${period2_from} to ${period2_to}`,
        user: req.user?.username,
      });

      success(res, comparison, 'KPI comparison retrieved successfully');
    } catch (error: any) {
      logger.error('Failed to retrieve KPI comparison', { error: error.message });
      errors.internalError(res, 'Failed to retrieve KPI comparison');
    }
  })
);

/**
 * @route   GET /api/v1/kpis/realtime
 * @desc    Get real-time metrics (last hour)
 * @access  Private
 */
router.get(
  '/realtime',
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    try {
      const metrics = await kpiService.getRealTimeMetrics();

      logger.info('Real-time metrics retrieved', { user: req.user?.username });

      success(res, metrics, 'Real-time metrics retrieved successfully');
    } catch (error: any) {
      logger.error('Failed to retrieve real-time metrics', { error: error.message });
      errors.internalError(res, 'Failed to retrieve real-time metrics');
    }
  })
);

/**
 * @route   GET /api/v1/kpis/daily
 * @desc    Get daily KPIs (legacy endpoint for compatibility)
 * @access  Private
 */
router.get(
  '/daily',
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    const today = new Date().toISOString().split('T')[0];
    
    try {
      const summary = await kpiService.getDailySummary(today, today);

      logger.info('Daily KPIs retrieved (legacy endpoint)', { user: req.user?.username });

      success(res, summary, 'Daily KPIs retrieved successfully');
    } catch (error: any) {
      logger.error('Failed to retrieve daily KPIs', { error: error.message });
      errors.internalError(res, 'Failed to retrieve daily KPIs');
    }
  })
);

export default router;

// Made with Bob
