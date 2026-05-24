import api from './api';
import { API_ENDPOINTS } from '../config/api';
import {
  DailySummary,
  TrendData,
  DepartmentFallout,
  FalloutReason,
  DateRange,
} from '../types';

export const kpiService = {
  // Get daily summary
  async getDailySummary(dateRange?: DateRange): Promise<DailySummary> {
    const params = dateRange ? { from: dateRange.from, to: dateRange.to } : {};
    const response = await api.get<{ data: DailySummary }>(
      API_ENDPOINTS.DAILY_SUMMARY,
      { params }
    );
    return response.data.data;
  },

  // Get trends data
  async getTrends(period: string = '7d', dateRange?: DateRange): Promise<TrendData[]> {
    const params: any = { period };
    if (dateRange) {
      params.from = dateRange.from;
      params.to = dateRange.to;
    }
    const response = await api.get<{ data: TrendData[] }>(
      API_ENDPOINTS.TRENDS,
      { params }
    );
    return response.data.data;
  },

  // Get department fallouts
  async getDepartmentFallouts(dateRange?: DateRange): Promise<DepartmentFallout[]> {
    const params = dateRange ? { from: dateRange.from, to: dateRange.to } : {};
    const response = await api.get<{ data: DepartmentFallout[] }>(
      API_ENDPOINTS.DEPARTMENT_FALLOUTS,
      { params }
    );
    return response.data.data;
  },

  // Get fallout reasons
  async getFalloutReasons(
    departmentId?: string,
    dateRange?: DateRange
  ): Promise<FalloutReason[]> {
    const params: any = {};
    if (departmentId) params.department_id = departmentId;
    if (dateRange) {
      params.from = dateRange.from;
      params.to = dateRange.to;
    }
    const response = await api.get<{ data: FalloutReason[] }>(
      API_ENDPOINTS.FALLOUT_REASONS,
      { params }
    );
    return response.data.data;
  },
};

// Made with Bob
