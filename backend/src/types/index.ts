// Enums
export enum OrderStatus {
  SUCCESS = 'SUCCESS',
  FALLOUT = 'FALLOUT',
}

export enum UserRole {
  ADMIN = 'ADMIN',
  MANAGER = 'MANAGER',
  DEPARTMENT_HEAD = 'DEPARTMENT_HEAD',
  VIEWER = 'VIEWER',
}

export enum AlertStatus {
  ACTIVE = 'ACTIVE',
  TRIGGERED = 'TRIGGERED',
  RESOLVED = 'RESOLVED',
  SNOOZED = 'SNOOZED',
}

export enum NotificationChannel {
  EMAIL = 'EMAIL',
  SLACK = 'SLACK',
  SMS = 'SMS',
}

// Database Models
export interface Department {
  department_id: string;
  department_name: string;
  description?: string;
  manager_email?: string;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
  created_by?: string;
  updated_by?: string;
}

export interface Order {
  order_id: string;
  order_date: Date;
  department_id: string;
  status: OrderStatus;
  fallout_reason?: string;
  fallout_code?: string;
  processing_time_ms?: number;
  customer_id?: string;
  order_value?: number;
  metadata?: Record<string, any>;
  created_at: Date;
  updated_at: Date;
}

export interface DailyKPI {
  date: Date;
  total_orders: number;
  successful_orders: number;
  fallout_orders: number;
  success_rate: number;
  avg_processing_time_ms?: number;
  min_processing_time_ms?: number;
  max_processing_time_ms?: number;
  total_order_value?: number;
  created_at: Date;
  updated_at: Date;
}

export interface DepartmentFallout {
  date: Date;
  department_id: string;
  fallout_count: number;
  total_orders: number;
  fallout_rate: number;
  created_at: Date;
  updated_at: Date;
}

export interface User {
  user_id: string;
  username: string;
  email: string;
  password_hash: string;
  full_name?: string;
  role: UserRole;
  department_id?: string;
  is_active: boolean;
  last_login_at?: Date;
  failed_login_attempts: number;
  account_locked_until?: Date;
  mfa_enabled: boolean;
  mfa_secret?: string;
  created_at: Date;
  updated_at: Date;
}

export interface UserSession {
  session_id: string;
  user_id: string;
  token_hash: string;
  ip_address?: string;
  user_agent?: string;
  expires_at: Date;
  created_at: Date;
  last_activity_at: Date;
}

export interface AlertRule {
  alert_rule_id: string;
  rule_name: string;
  description?: string;
  metric_type: string;
  threshold_value: number;
  comparison_operator: string;
  department_id?: string;
  notification_channels: NotificationChannel[];
  recipient_emails?: string[];
  slack_webhook_url?: string;
  sms_phone_numbers?: string[];
  is_enabled: boolean;
  check_frequency_minutes: number;
  created_by?: string;
  created_at: Date;
  updated_at: Date;
}

export interface AlertHistory {
  alert_id: string;
  alert_rule_id: string;
  status: AlertStatus;
  metric_value: number;
  threshold_value: number;
  message: string;
  triggered_at: Date;
  resolved_at?: Date;
  snoozed_until?: Date;
  notification_sent: boolean;
  notification_sent_at?: Date;
  metadata?: Record<string, any>;
}

export interface AuditLog {
  audit_id: string;
  user_id?: string;
  action: string;
  entity_type?: string;
  entity_id?: string;
  old_values?: Record<string, any>;
  new_values?: Record<string, any>;
  ip_address?: string;
  user_agent?: string;
  created_at: Date;
}

// API Request/Response Types
export interface CreateOrderRequest {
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

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  refreshToken: string;
  user: {
    user_id: string;
    username: string;
    email: string;
    full_name?: string;
    role: UserRole;
    department_id?: string;
  };
}

export interface KPISummaryResponse {
  date: string;
  total_orders: number;
  successful_orders: number;
  fallout_orders: number;
  success_rate: number;
  comparison: {
    previous_day: {
      total_orders: number;
      success_rate: number;
      change_percentage: number;
    };
  };
}

export interface TrendDataPoint {
  date: string;
  total_orders: number;
  successful_orders: number;
  fallout_orders: number;
  success_rate: number;
}

export interface TrendDataResponse {
  period: string;
  data: TrendDataPoint[];
}

export interface DepartmentFalloutResponse {
  department_id: string;
  department_name: string;
  fallout_count: number;
  total_orders: number;
  fallout_rate: number;
  percentage_of_total: number;
}

export interface FalloutReasonResponse {
  fallout_code: string;
  fallout_reason: string;
  occurrence_count: number;
  percentage: number;
}

// Query Parameters
export interface DateRangeQuery {
  from?: string;
  to?: string;
  period?: '7d' | '30d' | '90d' | 'custom';
}

export interface PaginationQuery {
  page?: number;
  limit?: number;
  sort?: string;
  order?: 'asc' | 'desc';
}

export interface OrderFilterQuery extends DateRangeQuery, PaginationQuery {
  department_id?: string;
  status?: OrderStatus;
  search?: string;
}

// Utility Types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
  };
}

export interface ErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: any;
  };
}

// JWT Payload
export interface JWTPayload {
  user_id: string;
  username: string;
  email: string;
  role: UserRole;
  department_id?: string;
  iat?: number;
  exp?: number;
}

// Express Request Extensions
export interface AuthenticatedRequest extends Express.Request {
  user?: JWTPayload;
}

// Aggregation Types
export interface AggregationResult {
  date: Date;
  total_orders: number;
  successful_orders: number;
  fallout_orders: number;
  success_rate: number;
}

// Export all types
export type {
  Express,
};

// Made with Bob
