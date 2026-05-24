import dotenv from 'dotenv';

dotenv.config();

export const config = {
  // Server
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '3000'),
  host: process.env.HOST || '0.0.0.0',
  apiPrefix: process.env.API_PREFIX || '/api/v1',

  // Database
  database: {
    url: process.env.DATABASE_URL,
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432'),
    name: process.env.DB_NAME || 'kpi_dashboard',
    user: process.env.DB_USER || 'kpi_user',
    password: process.env.DB_PASSWORD || 'kpi_password',
    poolMin: parseInt(process.env.DB_POOL_MIN || '2'),
    poolMax: parseInt(process.env.DB_POOL_MAX || '10'),
  },

  // Redis
  redis: {
    url: process.env.REDIS_URL,
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379'),
    password: process.env.REDIS_PASSWORD,
    db: parseInt(process.env.REDIS_DB || '0'),
  },

  // JWT
  jwt: {
    secret: process.env.JWT_SECRET || 'your-secret-key',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'your-refresh-secret-key',
    expiresIn: process.env.JWT_EXPIRY || '24h',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRY || '7d',
  },

  // CORS
  cors: {
    origin: process.env.CORS_ORIGIN || 'http://localhost:3001',
    credentials: process.env.CORS_CREDENTIALS === 'true',
  },

  // Rate Limiting
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '60000'),
    maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100'),
  },

  // Logging
  logging: {
    level: process.env.LOG_LEVEL || 'info',
    file: process.env.LOG_FILE || 'logs/app.log',
    maxSize: process.env.LOG_MAX_SIZE || '10m',
    maxFiles: process.env.LOG_MAX_FILES || '7',
  },

  // Email
  email: {
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER,
    password: process.env.SMTP_PASSWORD,
    from: process.env.EMAIL_FROM || 'noreply@company.com',
  },

  // Slack
  slack: {
    webhookUrl: process.env.SLACK_WEBHOOK_URL,
  },

  // Twilio (SMS)
  twilio: {
    accountSid: process.env.TWILIO_ACCOUNT_SID,
    authToken: process.env.TWILIO_AUTH_TOKEN,
    phoneNumber: process.env.TWILIO_PHONE_NUMBER,
  },

  // Application
  app: {
    name: process.env.APP_NAME || 'KPI Dashboard',
    url: process.env.APP_URL || 'http://localhost:3001',
  },

  // Session
  session: {
    secret: process.env.SESSION_SECRET || 'session-secret',
    timeoutMinutes: parseInt(process.env.SESSION_TIMEOUT_MINUTES || '30'),
    maxConcurrent: parseInt(process.env.MAX_CONCURRENT_SESSIONS || '3'),
  },

  // Security
  security: {
    bcryptRounds: parseInt(process.env.BCRYPT_ROUNDS || '12'),
    maxLoginAttempts: parseInt(process.env.MAX_LOGIN_ATTEMPTS || '5'),
    accountLockoutMinutes: parseInt(process.env.ACCOUNT_LOCKOUT_MINUTES || '30'),
  },

  // Features
  features: {
    enableMFA: process.env.ENABLE_MFA === 'true',
    enableAuditLog: process.env.ENABLE_AUDIT_LOG === 'true',
    enableRateLimiting: process.env.ENABLE_RATE_LIMITING === 'true',
    enableMetrics: process.env.ENABLE_METRICS === 'true',
  },

  // File Upload
  upload: {
    maxFileSize: parseInt(process.env.MAX_FILE_SIZE || '10485760'), // 10MB
    uploadDir: process.env.UPLOAD_DIR || 'uploads',
  },

  // Aggregation
  aggregation: {
    cron: process.env.AGGREGATION_CRON || '0 0 * * *',
    timezone: process.env.AGGREGATION_TIMEZONE || 'UTC',
  },

  // Monitoring
  monitoring: {
    metricsPort: parseInt(process.env.METRICS_PORT || '9090'),
  },
};

export default config;

// Made with Bob
