import { Router, Request, Response } from 'express';
import { orderService } from '../services/orderService';
import { authenticate, authorize } from '../middleware/auth';
import { validate, validateQuery, schemas } from '../middleware/validation';
import { asyncHandler } from '../middleware/errorHandler';
import { success, sendPaginated, errors } from '../utils/response';
import { UserRole } from '../types';
import Joi from 'joi';
import logger from '../utils/logger';

const router = Router();

// Query validation schema
const orderQuerySchema = Joi.object({
  department_id: Joi.string().optional(),
  status: Joi.string().valid('SUCCESS', 'FALLOUT').optional(),
  from: Joi.date().iso().optional(),
  to: Joi.date().iso().optional(),
  search: Joi.string().optional(),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(1000).default(50),
  sort: Joi.string().optional(),
  order: Joi.string().valid('asc', 'desc').default('desc'),
});

/**
 * @route   POST /api/v1/orders
 * @desc    Create new order
 * @access  Private (Admin, Manager)
 */
router.post(
  '/',
  authenticate,
  authorize(UserRole.ADMIN, UserRole.MANAGER),
  validate(schemas.createOrder),
  asyncHandler(async (req: Request, res: Response) => {
    const orderData = req.body;

    try {
      const order = await orderService.createOrder(orderData);

      logger.info('Order created', { order_id: order.order_id, user: req.user?.username });

      success(res, order, 'Order created successfully', 201);
    } catch (error: any) {
      logger.error('Order creation failed', { error: error.message, data: orderData });
      
      if (error.message.includes('not found') || error.message.includes('inactive')) {
        errors.badRequest(res, error.message);
      } else {
        errors.internalError(res, 'Failed to create order');
      }
    }
  })
);

/**
 * @route   POST /api/v1/orders/batch
 * @desc    Create multiple orders in batch
 * @access  Private (Admin, Manager)
 */
router.post(
  '/batch',
  authenticate,
  authorize(UserRole.ADMIN, UserRole.MANAGER),
  asyncHandler(async (req: Request, res: Response) => {
    const { orders } = req.body;

    if (!Array.isArray(orders) || orders.length === 0) {
      errors.badRequest(res, 'Orders array is required and must not be empty');
      return;
    }

    if (orders.length > 100) {
      errors.badRequest(res, 'Maximum 100 orders per batch');
      return;
    }

    try {
      const result = await orderService.createOrdersBatch(orders);

      logger.info('Batch order creation completed', {
        total: orders.length,
        created: result.created,
        failed: result.errors.length,
        user: req.user?.username,
      });

      success(res, result, 'Batch order creation completed', 201);
    } catch (error: any) {
      logger.error('Batch order creation failed', { error: error.message });
      errors.internalError(res, 'Batch order creation failed');
    }
  })
);

/**
 * @route   GET /api/v1/orders
 * @desc    Get all orders with filters and pagination
 * @access  Private
 */
router.get(
  '/',
  authenticate,
  validateQuery(orderQuerySchema),
  asyncHandler(async (req: Request, res: Response) => {
    const filters = req.query as any;

    // Department heads can only see their department's orders
    if (req.user?.role === UserRole.DEPARTMENT_HEAD && req.user.department_id) {
      filters.department_id = req.user.department_id;
    }

    try {
      const { orders, total } = await orderService.getOrders(filters);

      logger.info('Orders retrieved', {
        count: orders.length,
        total,
        filters,
        user: req.user?.username,
      });

      sendPaginated(res, orders, filters.page || 1, filters.limit || 50, total);
    } catch (error: any) {
      logger.error('Failed to retrieve orders', { error: error.message, filters });
      errors.internalError(res, 'Failed to retrieve orders');
    }
  })
);

/**
 * @route   GET /api/v1/orders/:id
 * @desc    Get order by ID
 * @access  Private
 */
router.get(
  '/:id',
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    const orderId = req.params.id;

    try {
      const order = await orderService.getOrderById(orderId);

      if (!order) {
        errors.notFound(res, `Order ${orderId} not found`);
        return;
      }

      // Department heads can only see their department's orders
      if (
        req.user?.role === UserRole.DEPARTMENT_HEAD &&
        req.user.department_id !== order.department_id
      ) {
        errors.forbidden(res, 'Access denied to this order');
        return;
      }

      logger.info('Order retrieved', { order_id: orderId, user: req.user?.username });

      success(res, order, 'Order retrieved successfully');
    } catch (error: any) {
      logger.error('Failed to retrieve order', { order_id: orderId, error: error.message });
      errors.internalError(res, 'Failed to retrieve order');
    }
  })
);

/**
 * @route   PUT /api/v1/orders/:id/status
 * @desc    Update order status
 * @access  Private (Admin, Manager)
 */
router.put(
  '/:id/status',
  authenticate,
  authorize(UserRole.ADMIN, UserRole.MANAGER),
  asyncHandler(async (req: Request, res: Response) => {
    const orderId = req.params.id;
    const { status, fallout_reason, fallout_code } = req.body;

    if (!status || !['SUCCESS', 'FALLOUT'].includes(status)) {
      errors.badRequest(res, 'Valid status (SUCCESS or FALLOUT) is required');
      return;
    }

    if (status === 'FALLOUT' && !fallout_reason) {
      errors.badRequest(res, 'Fallout reason is required for FALLOUT status');
      return;
    }

    try {
      const order = await orderService.updateOrderStatus(
        orderId,
        status,
        fallout_reason,
        fallout_code
      );

      logger.info('Order status updated', {
        order_id: orderId,
        status,
        user: req.user?.username,
      });

      success(res, order, 'Order status updated successfully');
    } catch (error: any) {
      logger.error('Failed to update order status', {
        order_id: orderId,
        error: error.message,
      });

      if (error.message.includes('not found')) {
        errors.notFound(res, error.message);
      } else {
        errors.internalError(res, 'Failed to update order status');
      }
    }
  })
);

/**
 * @route   DELETE /api/v1/orders/:id
 * @desc    Delete order
 * @access  Private (Admin only)
 */
router.delete(
  '/:id',
  authenticate,
  authorize(UserRole.ADMIN),
  asyncHandler(async (req: Request, res: Response) => {
    const orderId = req.params.id;

    try {
      await orderService.deleteOrder(orderId);

      logger.info('Order deleted', { order_id: orderId, user: req.user?.username });

      success(res, null, 'Order deleted successfully');
    } catch (error: any) {
      logger.error('Failed to delete order', { order_id: orderId, error: error.message });

      if (error.message.includes('not found')) {
        errors.notFound(res, error.message);
      } else {
        errors.internalError(res, 'Failed to delete order');
      }
    }
  })
);

/**
 * @route   GET /api/v1/orders/statistics
 * @desc    Get order statistics for date range
 * @access  Private
 */
router.get(
  '/stats/summary',
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    const { from, to, department_id } = req.query as any;

    if (!from || !to) {
      errors.badRequest(res, 'From and to dates are required');
      return;
    }

    // Department heads can only see their department's stats
    let deptId = department_id;
    if (req.user?.role === UserRole.DEPARTMENT_HEAD && req.user.department_id) {
      deptId = req.user.department_id;
    }

    try {
      const stats = await orderService.getOrderStatistics(from, to, deptId);

      logger.info('Order statistics retrieved', { from, to, department_id: deptId });

      success(res, stats, 'Order statistics retrieved successfully');
    } catch (error: any) {
      logger.error('Failed to retrieve order statistics', { error: error.message });
      errors.internalError(res, 'Failed to retrieve order statistics');
    }
  })
);

/**
 * @route   GET /api/v1/orders/customer/:customerId
 * @desc    Get orders by customer ID
 * @access  Private
 */
router.get(
  '/customer/:customerId',
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    const customerId = req.params.customerId;
    const limit = parseInt(req.query.limit as string) || 10;

    try {
      const orders = await orderService.getOrdersByCustomer(customerId, limit);

      logger.info('Customer orders retrieved', {
        customer_id: customerId,
        count: orders.length,
      });

      success(res, orders, 'Customer orders retrieved successfully');
    } catch (error: any) {
      logger.error('Failed to retrieve customer orders', {
        customer_id: customerId,
        error: error.message,
      });
      errors.internalError(res, 'Failed to retrieve customer orders');
    }
  })
);

/**
 * @route   GET /api/v1/orders/recent
 * @desc    Get recent orders
 * @access  Private
 */
router.get(
  '/list/recent',
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    const limit = parseInt(req.query.limit as string) || 10;
    
    // Department heads can only see their department's orders
    let departmentId: string | undefined;
    if (req.user?.role === UserRole.DEPARTMENT_HEAD && req.user.department_id) {
      departmentId = req.user.department_id;
    }

    try {
      const orders = await orderService.getRecentOrders(limit, departmentId);

      logger.info('Recent orders retrieved', { count: orders.length });

      success(res, orders, 'Recent orders retrieved successfully');
    } catch (error: any) {
      logger.error('Failed to retrieve recent orders', { error: error.message });
      errors.internalError(res, 'Failed to retrieve recent orders');
    }
  })
);

export default router;

// Made with Bob
