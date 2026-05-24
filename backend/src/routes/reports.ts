import { Router, Request, Response } from 'express';
import { reportService } from '../services/reportService';
import { authenticate, authorize } from '../middleware/auth';
import { validateQuery } from '../middleware/validation';
import { asyncHandler } from '../middleware/errorHandler';
import { success, errors } from '../utils/response';
import { UserRole } from '../types';
import Joi from 'joi';
import logger from '../utils/logger';

const router = Router();

// Validation schemas
const reportQuerySchema = Joi.object({
  from: Joi.date().iso().required(),
  to: Joi.date().iso().min(Joi.ref('from')).required(),
  department_id: Joi.string().optional(),
  status: Joi.string().valid('SUCCESS', 'FALLOUT').optional(),
  format: Joi.string().valid('csv', 'excel', 'pdf').default('csv'),
});

/**
 * @route   GET /api/v1/reports/orders/csv
 * @desc    Generate CSV report for orders
 * @access  Private (Manager, Admin)
 */
router.get(
  '/orders/csv',
  authenticate,
  authorize(UserRole.ADMIN, UserRole.MANAGER),
  validateQuery(reportQuerySchema),
  asyncHandler(async (req: Request, res: Response) => {
    const { from, to, department_id, status } = req.query as any;

    logger.info('Generating orders CSV report', { from, to, department_id, status, user: req.user?.username });

    const filepath = await reportService.generateOrdersCSV({
      from,
      to,
      department_id,
      status,
    });

    // Send file
    res.download(filepath, `orders-report-${from}-to-${to}.csv`, (err) => {
      if (err) {
        logger.error('Error sending CSV file', { error: err });
        errors.internalError(res, 'Failed to download report');
      }
    });
  })
);

/**
 * @route   GET /api/v1/reports/orders/excel
 * @desc    Generate Excel report for orders
 * @access  Private (Manager, Admin)
 */
router.get(
  '/orders/excel',
  authenticate,
  authorize(UserRole.ADMIN, UserRole.MANAGER),
  validateQuery(reportQuerySchema),
  asyncHandler(async (req: Request, res: Response) => {
    const { from, to, department_id, status } = req.query as any;

    logger.info('Generating orders Excel report', { from, to, department_id, status, user: req.user?.username });

    const filepath = await reportService.generateOrdersExcel({
      from,
      to,
      department_id,
      status,
    });

    // Send file
    res.download(filepath, `orders-report-${from}-to-${to}.xlsx`, (err) => {
      if (err) {
        logger.error('Error sending Excel file', { error: err });
        errors.internalError(res, 'Failed to download report');
      }
    });
  })
);

/**
 * @route   GET /api/v1/reports/kpi/csv
 * @desc    Generate CSV report for KPI summary
 * @access  Private (All authenticated users)
 */
router.get(
  '/kpi/csv',
  authenticate,
  validateQuery(reportQuerySchema),
  asyncHandler(async (req: Request, res: Response) => {
    const { from, to } = req.query as any;

    logger.info('Generating KPI CSV report', { from, to, user: req.user?.username });

    const filepath = await reportService.generateKPISummaryCSV(from, to);

    // Send file
    res.download(filepath, `kpi-summary-${from}-to-${to}.csv`, (err) => {
      if (err) {
        logger.error('Error sending KPI CSV file', { error: err });
        errors.internalError(res, 'Failed to download report');
      }
    });
  })
);

/**
 * @route   GET /api/v1/reports/comprehensive/excel
 * @desc    Generate comprehensive Excel report with multiple sheets
 * @access  Private (Manager, Admin)
 */
router.get(
  '/comprehensive/excel',
  authenticate,
  authorize(UserRole.ADMIN, UserRole.MANAGER),
  validateQuery(reportQuerySchema),
  asyncHandler(async (req: Request, res: Response) => {
    const { from, to } = req.query as any;

    logger.info('Generating comprehensive Excel report', { from, to, user: req.user?.username });

    const filepath = await reportService.generateComprehensiveExcel(from, to);

    // Send file
    res.download(filepath, `comprehensive-report-${from}-to-${to}.xlsx`, (err) => {
      if (err) {
        logger.error('Error sending comprehensive Excel file', { error: err });
        errors.internalError(res, 'Failed to download report');
      }
    });
  })
);

/**
 * @route   GET /api/v1/reports/kpi/pdf
 * @desc    Generate PDF report for KPI dashboard
 * @access  Private (Manager, Admin)
 */
router.get(
  '/kpi/pdf',
  authenticate,
  authorize(UserRole.ADMIN, UserRole.MANAGER),
  validateQuery(reportQuerySchema),
  asyncHandler(async (req: Request, res: Response) => {
    const { from, to } = req.query as any;

    logger.info('Generating KPI PDF report', { from, to, user: req.user?.username });

    const filepath = await reportService.generatePDFReport(from, to);

    // Send file
    res.download(filepath, `kpi-report-${from}-to-${to}.pdf`, (err) => {
      if (err) {
        logger.error('Error sending PDF file', { error: err });
        errors.internalError(res, 'Failed to download report');
      }
    });
  })
);

/**
 * @route   POST /api/v1/reports/cleanup
 * @desc    Clean up old report files (admin only)
 * @access  Private (Admin)
 */
router.post(
  '/cleanup',
  authenticate,
  authorize(UserRole.ADMIN),
  asyncHandler(async (req: Request, res: Response) => {
    logger.info('Cleaning up old reports', { user: req.user?.username });

    const deletedCount = await reportService.cleanupOldReports();

    success(res, { deleted_count: deletedCount }, 'Old reports cleaned up successfully');
  })
);

/**
 * @route   GET /api/v1/reports/formats
 * @desc    Get available report formats
 * @access  Private
 */
router.get(
  '/formats',
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    const formats = [
      {
        format: 'csv',
        name: 'CSV (Comma Separated Values)',
        description: 'Lightweight format, compatible with Excel and other tools',
        endpoints: ['/orders/csv', '/kpi/csv'],
      },
      {
        format: 'excel',
        name: 'Excel (XLSX)',
        description: 'Rich formatting with multiple sheets and styling',
        endpoints: ['/orders/excel', '/comprehensive/excel'],
      },
      {
        format: 'pdf',
        name: 'PDF (Portable Document Format)',
        description: 'Professional reports for printing and sharing',
        endpoints: ['/kpi/pdf'],
      },
    ];

    success(res, formats, 'Available report formats');
  })
);

export default router;

// Made with Bob