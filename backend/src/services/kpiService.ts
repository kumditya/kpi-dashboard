import { pool } from '../config/database';
import logger from '../utils/logger';
import {
  DailyKPI,
  TrendDataPoint,
  DepartmentFalloutResponse,
  FalloutReasonResponse,
  KPISummaryResponse,
} from '../types';

export class KPIService {
  /**
   * Get daily summary for a specific date or date range
   */
  async getDailySummary(from: string, to: string): Promise<KPISummaryResponse> {
    const result = await pool.query(
      `SELECT 
        DATE(order_date) as date,
        COUNT(*) as total_orders,
        COUNT(*) FILTER (WHERE status = 'SUCCESS') as successful_orders,
        COUNT(*) FILTER (WHERE status = 'FALLOUT') as fallout_orders,
        ROUND(COUNT(*) FILTER (WHERE status = 'SUCCESS')::numeric / NULLIF(COUNT(*), 0) * 100, 2) as success_rate,
        AVG(processing_time_ms) as avg_processing_time_ms
       FROM orders
       WHERE order_date >= $1 AND order_date <= $2
       GROUP BY DATE(order_date)
       ORDER BY date DESC
       LIMIT 1`,
      [from, to]
    );

    if (result.rows.length === 0) {
      return {
        date: from,
        total_orders: 0,
        successful_orders: 0,
        fallout_orders: 0,
        success_rate: 0,
        comparison: {
          previous_day: {
            total_orders: 0,
            success_rate: 0,
            change_percentage: 0,
          },
        },
      };
    }

    const current = result.rows[0];

    // Get previous day data for comparison
    const previousDate = new Date(from);
    previousDate.setDate(previousDate.getDate() - 1);
    const prevDateStr = previousDate.toISOString().split('T')[0];

    const prevResult = await pool.query(
      `SELECT 
        COUNT(*) as total_orders,
        ROUND(COUNT(*) FILTER (WHERE status = 'SUCCESS')::numeric / NULLIF(COUNT(*), 0) * 100, 2) as success_rate
       FROM orders
       WHERE DATE(order_date) = $1`,
      [prevDateStr]
    );

    const previous = prevResult.rows[0] || { total_orders: 0, success_rate: 0 };

    const changePercentage =
      previous.total_orders > 0
        ? ((current.total_orders - previous.total_orders) / previous.total_orders) * 100
        : 0;

    return {
      date: current.date,
      total_orders: parseInt(current.total_orders),
      successful_orders: parseInt(current.successful_orders),
      fallout_orders: parseInt(current.fallout_orders),
      success_rate: parseFloat(current.success_rate) || 0,
      comparison: {
        previous_day: {
          total_orders: parseInt(previous.total_orders),
          success_rate: parseFloat(previous.success_rate) || 0,
          change_percentage: parseFloat(changePercentage.toFixed(2)),
        },
      },
    };
  }

  /**
   * Get trend data for a period
   */
  async getTrends(from: string, to: string): Promise<TrendDataPoint[]> {
    const result = await pool.query(
      `SELECT 
        DATE(order_date) as date,
        COUNT(*) as total_orders,
        COUNT(*) FILTER (WHERE status = 'SUCCESS') as successful_orders,
        COUNT(*) FILTER (WHERE status = 'FALLOUT') as fallout_orders,
        ROUND(COUNT(*) FILTER (WHERE status = 'SUCCESS')::numeric / NULLIF(COUNT(*), 0) * 100, 2) as success_rate
       FROM orders
       WHERE order_date >= $1 AND order_date <= $2
       GROUP BY DATE(order_date)
       ORDER BY date ASC`,
      [from, to]
    );

    return result.rows.map((row) => ({
      date: row.date,
      total_orders: parseInt(row.total_orders),
      successful_orders: parseInt(row.successful_orders),
      fallout_orders: parseInt(row.fallout_orders),
      success_rate: parseFloat(row.success_rate) || 0,
    }));
  }

  /**
   * Get department fallout breakdown
   */
  async getDepartmentFallouts(from: string, to: string): Promise<DepartmentFalloutResponse[]> {
    const result = await pool.query(
      `SELECT 
        d.department_id,
        d.department_name,
        COUNT(*) FILTER (WHERE o.status = 'FALLOUT') as fallout_count,
        COUNT(*) as total_orders,
        ROUND(COUNT(*) FILTER (WHERE o.status = 'FALLOUT')::numeric / NULLIF(COUNT(*), 0) * 100, 2) as fallout_rate
       FROM departments d
       LEFT JOIN orders o ON d.department_id = o.department_id 
         AND o.order_date >= $1 AND o.order_date <= $2
       WHERE d.is_active = true
       GROUP BY d.department_id, d.department_name
       HAVING COUNT(*) > 0
       ORDER BY fallout_count DESC`,
      [from, to]
    );

    // Calculate total fallouts for percentage
    const totalFallouts = result.rows.reduce((sum, row) => sum + parseInt(row.fallout_count), 0);

    return result.rows.map((row) => ({
      department_id: row.department_id,
      department_name: row.department_name,
      fallout_count: parseInt(row.fallout_count),
      total_orders: parseInt(row.total_orders),
      fallout_rate: parseFloat(row.fallout_rate) || 0,
      percentage_of_total: totalFallouts > 0 ? (parseInt(row.fallout_count) / totalFallouts) * 100 : 0,
    }));
  }

  /**
   * Get fallout reasons breakdown
   */
  async getFalloutReasons(
    from: string,
    to: string,
    departmentId?: string,
    limit: number = 10
  ): Promise<FalloutReasonResponse[]> {
    const params: any[] = [from, to];
    let departmentFilter = '';

    if (departmentId) {
      departmentFilter = 'AND department_id = $3';
      params.push(departmentId);
    }

    const result = await pool.query(
      `SELECT 
        COALESCE(fallout_code, 'UNKNOWN') as fallout_code,
        COALESCE(fallout_reason, 'Unknown reason') as fallout_reason,
        COUNT(*) as occurrence_count
       FROM orders
       WHERE status = 'FALLOUT' 
         AND order_date >= $1 AND order_date <= $2
         ${departmentFilter}
       GROUP BY fallout_code, fallout_reason
       ORDER BY occurrence_count DESC
       LIMIT ${limit}`,
      params
    );

    // Calculate total for percentages
    const total = result.rows.reduce((sum, row) => sum + parseInt(row.occurrence_count), 0);

    return result.rows.map((row) => ({
      fallout_code: row.fallout_code,
      fallout_reason: row.fallout_reason,
      occurrence_count: parseInt(row.occurrence_count),
      percentage: total > 0 ? (parseInt(row.occurrence_count) / total) * 100 : 0,
    }));
  }

  /**
   * Aggregate daily KPIs (for scheduled job)
   */
  async aggregateDailyKPIs(date: string): Promise<void> {
    try {
      // Check if aggregation already exists
      const existing = await pool.query(
        `SELECT date FROM daily_kpis WHERE date = $1`,
        [date]
      );

      if (existing.rows.length > 0) {
        logger.info('Daily KPI aggregation already exists, updating', { date });
        await pool.query(`DELETE FROM daily_kpis WHERE date = $1`, [date]);
      }

      // Aggregate order data
      const result = await pool.query(
        `INSERT INTO daily_kpis (
          date, total_orders, successful_orders, fallout_orders, success_rate,
          avg_processing_time_ms, min_processing_time_ms, max_processing_time_ms,
          total_order_value, created_at, updated_at
        )
        SELECT 
          DATE($1) as date,
          COUNT(*) as total_orders,
          COUNT(*) FILTER (WHERE status = 'SUCCESS') as successful_orders,
          COUNT(*) FILTER (WHERE status = 'FALLOUT') as fallout_orders,
          ROUND(COUNT(*) FILTER (WHERE status = 'SUCCESS')::numeric / NULLIF(COUNT(*), 0) * 100, 2) as success_rate,
          AVG(processing_time_ms) as avg_processing_time_ms,
          MIN(processing_time_ms) as min_processing_time_ms,
          MAX(processing_time_ms) as max_processing_time_ms,
          SUM(order_value) as total_order_value,
          NOW() as created_at,
          NOW() as updated_at
        FROM orders
        WHERE DATE(order_date) = DATE($1)
        RETURNING *`,
        [date]
      );

      // Aggregate department fallouts
      await pool.query(
        `INSERT INTO department_fallouts (
          date, department_id, fallout_count, total_orders, fallout_rate, created_at, updated_at
        )
        SELECT 
          DATE($1) as date,
          department_id,
          COUNT(*) FILTER (WHERE status = 'FALLOUT') as fallout_count,
          COUNT(*) as total_orders,
          ROUND(COUNT(*) FILTER (WHERE status = 'FALLOUT')::numeric / NULLIF(COUNT(*), 0) * 100, 2) as fallout_rate,
          NOW() as created_at,
          NOW() as updated_at
        FROM orders
        WHERE DATE(order_date) = DATE($1)
        GROUP BY department_id
        ON CONFLICT (date, department_id) 
        DO UPDATE SET
          fallout_count = EXCLUDED.fallout_count,
          total_orders = EXCLUDED.total_orders,
          fallout_rate = EXCLUDED.fallout_rate,
          updated_at = NOW()`,
        [date]
      );

      logger.info('Daily KPI aggregation completed', { date, orders: result.rows[0]?.total_orders || 0 });
    } catch (error) {
      logger.error('Daily KPI aggregation failed', { date, error });
      throw error;
    }
  }

  /**
   * Get KPI comparison between two periods
   */
  async getKPIComparison(
    period1From: string,
    period1To: string,
    period2From: string,
    period2To: string
  ): Promise<any> {
    const period1 = await pool.query(
      `SELECT 
        COUNT(*) as total_orders,
        COUNT(*) FILTER (WHERE status = 'SUCCESS') as successful_orders,
        COUNT(*) FILTER (WHERE status = 'FALLOUT') as fallout_orders,
        ROUND(COUNT(*) FILTER (WHERE status = 'SUCCESS')::numeric / NULLIF(COUNT(*), 0) * 100, 2) as success_rate,
        AVG(processing_time_ms) as avg_processing_time_ms
       FROM orders
       WHERE order_date >= $1 AND order_date <= $2`,
      [period1From, period1To]
    );

    const period2 = await pool.query(
      `SELECT 
        COUNT(*) as total_orders,
        COUNT(*) FILTER (WHERE status = 'SUCCESS') as successful_orders,
        COUNT(*) FILTER (WHERE status = 'FALLOUT') as fallout_orders,
        ROUND(COUNT(*) FILTER (WHERE status = 'SUCCESS')::numeric / NULLIF(COUNT(*), 0) * 100, 2) as success_rate,
        AVG(processing_time_ms) as avg_processing_time_ms
       FROM orders
       WHERE order_date >= $1 AND order_date <= $2`,
      [period2From, period2To]
    );

    return {
      period1: period1.rows[0],
      period2: period2.rows[0],
      changes: {
        total_orders: parseInt(period1.rows[0].total_orders) - parseInt(period2.rows[0].total_orders),
        success_rate: parseFloat(period1.rows[0].success_rate) - parseFloat(period2.rows[0].success_rate),
      },
    };
  }

  /**
   * Get real-time metrics (last hour)
   */
  async getRealTimeMetrics(): Promise<any> {
    const result = await pool.query(
      `SELECT 
        COUNT(*) as total_orders,
        COUNT(*) FILTER (WHERE status = 'SUCCESS') as successful_orders,
        COUNT(*) FILTER (WHERE status = 'FALLOUT') as fallout_orders,
        ROUND(COUNT(*) FILTER (WHERE status = 'SUCCESS')::numeric / NULLIF(COUNT(*), 0) * 100, 2) as success_rate,
        AVG(processing_time_ms) as avg_processing_time_ms
       FROM orders
       WHERE created_at >= NOW() - INTERVAL '1 hour'`
    );

    return result.rows[0];
  }
}

export const kpiService = new KPIService();

// Made with Bob