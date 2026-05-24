import { v4 as uuidv4 } from 'uuid';
import { pool } from '../config/database';
import logger from '../utils/logger';
import { Order, OrderStatus, CreateOrderRequest, OrderFilterQuery } from '../types';

export class OrderService {
  /**
   * Create a new order
   */
  async createOrder(orderData: CreateOrderRequest): Promise<Order> {
    const {
      order_id,
      order_date,
      department_id,
      status,
      fallout_reason,
      fallout_code,
      processing_time_ms,
      customer_id,
      order_value,
      metadata,
    } = orderData;

    // Validate department exists
    const deptResult = await pool.query(
      `SELECT department_id FROM departments WHERE department_id = $1 AND is_active = true`,
      [department_id]
    );

    if (deptResult.rows.length === 0) {
      throw new Error(`Department ${department_id} not found or inactive`);
    }

    // Check for duplicate order_id
    const existingOrder = await pool.query(
      `SELECT order_id FROM orders WHERE order_id = $1`,
      [order_id]
    );

    if (existingOrder.rows.length > 0) {
      logger.warn('Duplicate order_id detected', { order_id });
      // Return existing order (idempotency)
      return existingOrder.rows[0];
    }

    // Insert order
    const result = await pool.query(
      `INSERT INTO orders (
        order_id, order_date, department_id, status, fallout_reason, fallout_code,
        processing_time_ms, customer_id, order_value, metadata, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW(), NOW())
      RETURNING *`,
      [
        order_id,
        order_date,
        department_id,
        status,
        fallout_reason,
        fallout_code,
        processing_time_ms,
        customer_id,
        order_value,
        metadata ? JSON.stringify(metadata) : null,
      ]
    );

    logger.info('Order created', { order_id, status });

    return result.rows[0];
  }

  /**
   * Create multiple orders in batch
   */
  async createOrdersBatch(orders: CreateOrderRequest[]): Promise<{ created: number; errors: any[] }> {
    let created = 0;
    const errors: any[] = [];

    for (const orderData of orders) {
      try {
        await this.createOrder(orderData);
        created++;
      } catch (error: any) {
        errors.push({
          order_id: orderData.order_id,
          error: error.message,
        });
        logger.error('Failed to create order in batch', { order_id: orderData.order_id, error: error.message });
      }
    }

    logger.info('Batch order creation completed', { total: orders.length, created, failed: errors.length });

    return { created, errors };
  }

  /**
   * Get order by ID
   */
  async getOrderById(orderId: string): Promise<Order | null> {
    const result = await pool.query(
      `SELECT o.*, d.department_name 
       FROM orders o
       LEFT JOIN departments d ON o.department_id = d.department_id
       WHERE o.order_id = $1`,
      [orderId]
    );

    return result.rows.length > 0 ? result.rows[0] : null;
  }

  /**
   * Get orders with filters and pagination
   */
  async getOrders(filters: OrderFilterQuery): Promise<{ orders: Order[]; total: number }> {
    const {
      department_id,
      status,
      from,
      to,
      search,
      page = 1,
      limit = 50,
      sort = 'order_date',
      order = 'desc',
    } = filters;

    // Build WHERE clause
    const conditions: string[] = [];
    const params: any[] = [];
    let paramIndex = 1;

    if (department_id) {
      conditions.push(`o.department_id = $${paramIndex}`);
      params.push(department_id);
      paramIndex++;
    }

    if (status) {
      conditions.push(`o.status = $${paramIndex}`);
      params.push(status);
      paramIndex++;
    }

    if (from) {
      conditions.push(`o.order_date >= $${paramIndex}`);
      params.push(from);
      paramIndex++;
    }

    if (to) {
      conditions.push(`o.order_date <= $${paramIndex}`);
      params.push(to);
      paramIndex++;
    }

    if (search) {
      conditions.push(`(o.order_id ILIKE $${paramIndex} OR o.customer_id ILIKE $${paramIndex})`);
      params.push(`%${search}%`);
      paramIndex++;
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    // Get total count
    const countResult = await pool.query(
      `SELECT COUNT(*) as total FROM orders o ${whereClause}`,
      params
    );
    const total = parseInt(countResult.rows[0].total);

    // Get orders
    const offset = (page - 1) * limit;
    const validSortColumns = ['order_date', 'order_id', 'status', 'processing_time_ms'];
    const sortColumn = validSortColumns.includes(sort) ? sort : 'order_date';
    const sortOrder = order === 'asc' ? 'ASC' : 'DESC';

    const result = await pool.query(
      `SELECT o.*, d.department_name 
       FROM orders o
       LEFT JOIN departments d ON o.department_id = d.department_id
       ${whereClause}
       ORDER BY o.${sortColumn} ${sortOrder}
       LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
      [...params, limit, offset]
    );

    return {
      orders: result.rows,
      total,
    };
  }

  /**
   * Update order status
   */
  async updateOrderStatus(
    orderId: string,
    status: OrderStatus,
    falloutReason?: string,
    falloutCode?: string
  ): Promise<Order> {
    const result = await pool.query(
      `UPDATE orders 
       SET status = $1, fallout_reason = $2, fallout_code = $3, updated_at = NOW()
       WHERE order_id = $4
       RETURNING *`,
      [status, falloutReason, falloutCode, orderId]
    );

    if (result.rows.length === 0) {
      throw new Error(`Order ${orderId} not found`);
    }

    logger.info('Order status updated', { order_id: orderId, status });

    return result.rows[0];
  }

  /**
   * Delete order (soft delete by marking as inactive)
   */
  async deleteOrder(orderId: string): Promise<void> {
    const result = await pool.query(
      `DELETE FROM orders WHERE order_id = $1 RETURNING order_id`,
      [orderId]
    );

    if (result.rows.length === 0) {
      throw new Error(`Order ${orderId} not found`);
    }

    logger.info('Order deleted', { order_id: orderId });
  }

  /**
   * Get order statistics for a date range
   */
  async getOrderStatistics(from: string, to: string, departmentId?: string): Promise<any> {
    const params: any[] = [from, to];
    let departmentFilter = '';

    if (departmentId) {
      departmentFilter = 'AND department_id = $3';
      params.push(departmentId);
    }

    const result = await pool.query(
      `SELECT 
        COUNT(*) as total_orders,
        COUNT(*) FILTER (WHERE status = 'SUCCESS') as successful_orders,
        COUNT(*) FILTER (WHERE status = 'FALLOUT') as fallout_orders,
        ROUND(COUNT(*) FILTER (WHERE status = 'SUCCESS')::numeric / NULLIF(COUNT(*), 0) * 100, 2) as success_rate,
        AVG(processing_time_ms) as avg_processing_time_ms,
        MIN(processing_time_ms) as min_processing_time_ms,
        MAX(processing_time_ms) as max_processing_time_ms,
        SUM(order_value) as total_order_value
       FROM orders
       WHERE order_date >= $1 AND order_date <= $2 ${departmentFilter}`,
      params
    );

    return result.rows[0];
  }

  /**
   * Get orders by customer
   */
  async getOrdersByCustomer(customerId: string, limit: number = 10): Promise<Order[]> {
    const result = await pool.query(
      `SELECT o.*, d.department_name 
       FROM orders o
       LEFT JOIN departments d ON o.department_id = d.department_id
       WHERE o.customer_id = $1
       ORDER BY o.order_date DESC
       LIMIT $2`,
      [customerId, limit]
    );

    return result.rows;
  }

  /**
   * Get recent orders
   */
  async getRecentOrders(limit: number = 10, departmentId?: string): Promise<Order[]> {
    const params: any[] = [limit];
    let departmentFilter = '';

    if (departmentId) {
      departmentFilter = 'WHERE o.department_id = $2';
      params.push(departmentId);
    }

    const result = await pool.query(
      `SELECT o.*, d.department_name 
       FROM orders o
       LEFT JOIN departments d ON o.department_id = d.department_id
       ${departmentFilter}
       ORDER BY o.created_at DESC
       LIMIT $1`,
      params
    );

    return result.rows;
  }
}

export const orderService = new OrderService();

// Made with Bob