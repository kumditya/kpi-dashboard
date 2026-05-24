// API Configuration
export const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3000/api/v1';
export const REFRESH_INTERVAL = parseInt(process.env.REACT_APP_REFRESH_INTERVAL || '300000', 10); // 5 minutes

// API Endpoints
export const API_ENDPOINTS = {
  // Auth
  LOGIN: '/auth/login',
  LOGOUT: '/auth/logout',
  REFRESH_TOKEN: '/auth/refresh',
  ME: '/auth/me',
  
  // KPIs
  DAILY_SUMMARY: '/kpis/daily-summary',
  TRENDS: '/kpis/trends',
  DEPARTMENT_FALLOUTS: '/kpis/department-fallouts',
  FALLOUT_REASONS: '/kpis/fallout-reasons',
  
  // Orders
  ORDERS: '/orders',
  ORDER_BY_ID: (id: string) => `/orders/${id}`,
  
  // Departments
  DEPARTMENTS: '/departments',
  DEPARTMENT_BY_ID: (id: string) => `/departments/${id}`,
  
  // Users
  USERS: '/users',
  USER_BY_ID: (id: string) => `/users/${id}`,
  
  // Alerts
  ALERT_RULES: '/alerts/rules',
  ALERT_RULE_BY_ID: (id: string) => `/alerts/rules/${id}`,
  ALERT_HISTORY: '/alerts/history',
  
  // Health
  HEALTH: '/health',
  HEALTH_DB: '/health/db',
  HEALTH_DETAILED: '/health/detailed',
};

// Local Storage Keys
export const STORAGE_KEYS = {
  AUTH_TOKEN: 'kpi_dashboard_token',
  USER: 'kpi_dashboard_user',
  DATE_RANGE: 'kpi_dashboard_date_range',
  THEME: 'kpi_dashboard_theme',
};

// Query Keys for React Query
export const QUERY_KEYS = {
  DAILY_SUMMARY: 'dailySummary',
  TRENDS: 'trends',
  DEPARTMENT_FALLOUTS: 'departmentFallouts',
  FALLOUT_REASONS: 'falloutReasons',
  DEPARTMENTS: 'departments',
  USERS: 'users',
  ALERT_RULES: 'alertRules',
  ALERT_HISTORY: 'alertHistory',
  ORDERS: 'orders',
  HEALTH: 'health',
};

// Made with Bob
