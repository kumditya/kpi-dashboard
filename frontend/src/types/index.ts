// User types
export interface User {
  user_id: string;
  username: string;
  email: string;
  full_name: string;
  role: UserRole;
  department_id?: string;
  is_active: boolean;
  last_login_at?: string;
  created_at: string;
}

export type UserRole = 'ADMIN' | 'MANAGER' | 'DEPARTMENT_HEAD' | 'VIEWER';

export interface LoginCredentials {
  username: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

// Order types
export interface Order {
  order_id: string;
  order_date: string;
  department_id: string;
  status: OrderStatus;
  fallout_reason?: string;
  fallout_code?: string;
  processing_time_ms?: number;
  customer_id?: string;
  order_value?: number;
  metadata?: Record<string, any>;
}

export type OrderStatus = 'SUCCESS' | 'FALLOUT';

// KPI types
export interface DailySummary {
  date: string;
  total_orders: number;
  successful_orders: number;
  fallout_orders: number;
  success_rate: number;
  avg_processing_time_ms?: number;
  comparison?: {
    total_orders_change: number;
    success_rate_change: number;
  };
}

export interface TrendData {
  date: string;
  total_orders: number;
  successful_orders: number;
  fallout_orders: number;
  success_rate: number;
}

export interface DepartmentFallout {
  department_id: string;
  department_name: string;
  fallout_count: number;
  total_orders: number;
  fallout_rate: number;
}

export interface FalloutReason {
  fallout_code: string;
  fallout_reason: string;
  occurrence_count: number;
  percentage: number;
}

// Department types
export interface Department {
  department_id: string;
  department_name: string;
  description?: string;
  manager_email?: string;
  is_active: boolean;
  created_at: string;
}

// Alert types
export interface AlertRule {
  alert_rule_id: string;
  rule_name: string;
  description?: string;
  metric_type: MetricType;
  threshold_value: number;
  comparison_operator: ComparisonOperator;
  department_id?: string;
  notification_channels: NotificationChannel[];
  recipient_emails?: string[];
  slack_webhook_url?: string;
  sms_phone_numbers?: string[];
  is_enabled: boolean;
  check_frequency_minutes: number;
  created_at: string;
}

export type MetricType = 'FALLOUT_RATE' | 'DEPARTMENT_FALLOUT' | 'PROCESSING_TIME';
export type ComparisonOperator = '>' | '<' | '>=' | '<=' | '=';
export type NotificationChannel = 'EMAIL' | 'SLACK' | 'SMS';
export type AlertStatus = 'ACTIVE' | 'TRIGGERED' | 'RESOLVED' | 'SNOOZED';

export interface AlertHistory {
  alert_id: string;
  alert_rule_id: string;
  status: AlertStatus;
  metric_value: number;
  threshold_value: number;
  message: string;
  triggered_at: string;
  resolved_at?: string;
  snoozed_until?: string;
  notification_sent: boolean;
}

// Date range types
export interface DateRange {
  from: string;
  to: string;
}

export type DateRangePreset = 'today' | 'yesterday' | 'last7days' | 'last30days' | 'thisMonth' | 'custom';

// API response types
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface ApiError {
  success: false;
  error: string;
  message: string;
  statusCode: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// Chart data types
export interface ChartDataPoint {
  name: string;
  value: number;
  [key: string]: any;
}

// Filter types
export interface DashboardFilters {
  dateRange: DateRange;
  departmentId?: string;
}

// System health types
export interface SystemHealth {
  status: string;
  timestamp: string;
  uptime: number;
  environment: string;
  services: {
    database: {
      status: string;
      responseTime: string;
    };
    api: {
      status: string;
    };
  };
}

// Made with Bob
