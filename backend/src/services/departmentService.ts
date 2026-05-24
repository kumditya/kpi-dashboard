import { v4 as uuidv4 } from 'uuid';
import { pool } from '../config/database';
import logger from '../utils/logger';
import { Department } from '../types';

export class DepartmentService {
  /**
   * Get all departments
   */
  async getAllDepartments(includeInactive: boolean = false): Promise<Department[]> {
    const whereClause = includeInactive ? '' : 'WHERE is_active = true';
    
    const result = await pool.query(
      `SELECT * FROM departments ${whereClause} ORDER BY department_name ASC`
    );

    return result.rows;
  }

  /**
   * Get department by ID
   */
  async getDepartmentById(departmentId: string): Promise<Department | null> {
    const result = await pool.query(
      `SELECT * FROM departments WHERE department_id = $1`,
      [departmentId]
    );

    return result.rows.length > 0 ? result.rows[0] : null;
  }

  /**
   * Create new department
   */
  async createDepartment(data: {
    department_id: string;
    department_name: string;
    description?: string;
    manager_email?: string;
    created_by?: string;
  }): Promise<Department> {
    const { department_id, department_name, description, manager_email, created_by } = data;

    // Check if department_id already exists
    const existing = await pool.query(
      `SELECT department_id FROM departments WHERE department_id = $1`,
      [department_id]
    );

    if (existing.rows.length > 0) {
      throw new Error(`Department with ID ${department_id} already exists`);
    }

    const result = await pool.query(
      `INSERT INTO departments (
        department_id, department_name, description, manager_email, 
        is_active, created_at, updated_at, created_by
      ) VALUES ($1, $2, $3, $4, true, NOW(), NOW(), $5)
      RETURNING *`,
      [department_id, department_name, description, manager_email, created_by]
    );

    logger.info('Department created', { department_id, department_name });

    return result.rows[0];
  }

  /**
   * Update department
   */
  async updateDepartment(
    departmentId: string,
    data: {
      department_name?: string;
      description?: string;
      manager_email?: string;
      is_active?: boolean;
      updated_by?: string;
    }
  ): Promise<Department> {
    const { department_name, description, manager_email, is_active, updated_by } = data;

    const updates: string[] = [];
    const params: any[] = [];
    let paramIndex = 1;

    if (department_name !== undefined) {
      updates.push(`department_name = $${paramIndex}`);
      params.push(department_name);
      paramIndex++;
    }

    if (description !== undefined) {
      updates.push(`description = $${paramIndex}`);
      params.push(description);
      paramIndex++;
    }

    if (manager_email !== undefined) {
      updates.push(`manager_email = $${paramIndex}`);
      params.push(manager_email);
      paramIndex++;
    }

    if (is_active !== undefined) {
      updates.push(`is_active = $${paramIndex}`);
      params.push(is_active);
      paramIndex++;
    }

    if (updated_by !== undefined) {
      updates.push(`updated_by = $${paramIndex}`);
      params.push(updated_by);
      paramIndex++;
    }

    updates.push(`updated_at = NOW()`);

    if (updates.length === 1) {
      throw new Error('No fields to update');
    }

    params.push(departmentId);

    const result = await pool.query(
      `UPDATE departments 
       SET ${updates.join(', ')}
       WHERE department_id = $${paramIndex}
       RETURNING *`,
      params
    );

    if (result.rows.length === 0) {
      throw new Error(`Department ${departmentId} not found`);
    }

    logger.info('Department updated', { department_id: departmentId });

    return result.rows[0];
  }

  /**
   * Delete department (soft delete)
   */
  async deleteDepartment(departmentId: string): Promise<void> {
    // Check if department has orders
    const ordersResult = await pool.query(
      `SELECT COUNT(*) as count FROM orders WHERE department_id = $1`,
      [departmentId]
    );

    const orderCount = parseInt(ordersResult.rows[0].count);

    if (orderCount > 0) {
      // Soft delete - mark as inactive
      await pool.query(
        `UPDATE departments SET is_active = false, updated_at = NOW() WHERE department_id = $1`,
        [departmentId]
      );
      logger.info('Department soft deleted (has orders)', { department_id: departmentId, order_count: orderCount });
    } else {
      // Hard delete - no orders associated
      const result = await pool.query(
        `DELETE FROM departments WHERE department_id = $1 RETURNING department_id`,
        [departmentId]
      );

      if (result.rows.length === 0) {
        throw new Error(`Department ${departmentId} not found`);
      }

      logger.info('Department hard deleted', { department_id: departmentId });
    }
  }

  /**
   * Get department statistics
   */
  async getDepartmentStatistics(departmentId: string, from: string, to: string): Promise<any> {
    const result = await pool.query(
      `SELECT 
        d.department_id,
        d.department_name,
        COUNT(o.order_id) as total_orders,
        COUNT(o.order_id) FILTER (WHERE o.status = 'SUCCESS') as successful_orders,
        COUNT(o.order_id) FILTER (WHERE o.status = 'FALLOUT') as fallout_orders,
        ROUND(COUNT(o.order_id) FILTER (WHERE o.status = 'SUCCESS')::numeric / NULLIF(COUNT(o.order_id), 0) * 100, 2) as success_rate,
        AVG(o.processing_time_ms) as avg_processing_time_ms,
        SUM(o.order_value) as total_order_value
       FROM departments d
       LEFT JOIN orders o ON d.department_id = o.department_id 
         AND o.order_date >= $2 AND o.order_date <= $3
       WHERE d.department_id = $1
       GROUP BY d.department_id, d.department_name`,
      [departmentId, from, to]
    );

    if (result.rows.length === 0) {
      throw new Error(`Department ${departmentId} not found`);
    }

    return result.rows[0];
  }

  /**
   * Get all departments with statistics
   */
  async getAllDepartmentsWithStats(from: string, to: string): Promise<any[]> {
    const result = await pool.query(
      `SELECT 
        d.department_id,
        d.department_name,
        d.description,
        d.manager_email,
        d.is_active,
        COUNT(o.order_id) as total_orders,
        COUNT(o.order_id) FILTER (WHERE o.status = 'SUCCESS') as successful_orders,
        COUNT(o.order_id) FILTER (WHERE o.status = 'FALLOUT') as fallout_orders,
        ROUND(COUNT(o.order_id) FILTER (WHERE o.status = 'SUCCESS')::numeric / NULLIF(COUNT(o.order_id), 0) * 100, 2) as success_rate
       FROM departments d
       LEFT JOIN orders o ON d.department_id = o.department_id 
         AND o.order_date >= $1 AND o.order_date <= $2
       WHERE d.is_active = true
       GROUP BY d.department_id, d.department_name, d.description, d.manager_email, d.is_active
       ORDER BY d.department_name ASC`,
      [from, to]
    );

    return result.rows;
  }
}

export const departmentService = new DepartmentService();

// Made with Bob