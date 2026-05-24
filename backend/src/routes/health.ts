import { Router, Request, Response } from 'express';
import { query } from '../config/database';
import { sendSuccess, errors } from '../utils/response';
import logger from '../utils/logger';

const router = Router();

/**
 * @route   GET /api/v1/health
 * @desc    Health check endpoint
 * @access  Public
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    const response = {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: process.env.NODE_ENV || 'development',
    };

    return sendSuccess(res, response);
  } catch (error) {
    logger.error('Health check failed:', error);
    return errors.internalError(res);
  }
});

/**
 * @route   GET /api/v1/health/db
 * @desc    Database health check
 * @access  Public
 */
router.get('/db', async (req: Request, res: Response) => {
  try {
    const start = Date.now();
    await query('SELECT 1');
    const duration = Date.now() - start;

    const response = {
      status: 'ok',
      database: 'connected',
      responseTime: `${duration}ms`,
      timestamp: new Date().toISOString(),
    };

    return sendSuccess(res, response);
  } catch (error) {
    logger.error('Database health check failed:', error);
    return errors.serviceUnavailable(res, 'Database connection failed');
  }
});

/**
 * @route   GET /api/v1/health/detailed
 * @desc    Detailed health check with system info
 * @access  Public
 */
router.get('/detailed', async (req: Request, res: Response) => {
  try {
    // Check database
    let dbStatus = 'disconnected';
    let dbResponseTime = 0;
    try {
      const start = Date.now();
      await query('SELECT 1');
      dbResponseTime = Date.now() - start;
      dbStatus = 'connected';
    } catch (error) {
      logger.error('Database check failed:', error);
    }

    const response = {
      status: dbStatus === 'connected' ? 'healthy' : 'degraded',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: process.env.NODE_ENV || 'development',
      version: '1.0.0',
      services: {
        database: {
          status: dbStatus,
          responseTime: `${dbResponseTime}ms`,
        },
        api: {
          status: 'running',
        },
      },
      system: {
        platform: process.platform,
        nodeVersion: process.version,
        memory: {
          total: `${Math.round(process.memoryUsage().heapTotal / 1024 / 1024)}MB`,
          used: `${Math.round(process.memoryUsage().heapUsed / 1024 / 1024)}MB`,
        },
      },
    };

    return sendSuccess(res, response);
  } catch (error) {
    logger.error('Detailed health check failed:', error);
    return errors.internalError(res);
  }
});

export default router;

// Made with Bob
