-- ============================================================================
-- KPI Reporting Dashboard - Database Schema
-- Database: PostgreSQL 14+
-- Version: 1.0
-- Created: 2026-05-21
-- ============================================================================

-- ============================================================================
-- EXTENSIONS
-- ============================================================================

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Enable pg_trgm for text search optimization
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- ============================================================================
-- ENUMS
-- ============================================================================

-- Order status enumeration
CREATE TYPE order_status AS ENUM ('SUCCESS', 'FALLOUT');

-- User role enumeration
CREATE TYPE user_role AS ENUM ('ADMIN', 'MANAGER', 'DEPARTMENT_HEAD', 'VIEWER');

-- Alert status enumeration
CREATE TYPE alert_status AS ENUM ('ACTIVE', 'TRIGGERED', 'RESOLVED', 'SNOOZED');

-- Notification channel enumeration
CREATE TYPE notification_channel AS ENUM ('EMAIL', 'SLACK', 'SMS');

-- ============================================================================
-- CORE TABLES
-- ============================================================================

-- Departments table
CREATE TABLE departments (
    department_id VARCHAR(50) PRIMARY KEY,
    department_name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    manager_email VARCHAR(255),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(100),
    updated_by VARCHAR(100)
);

-- Create index for active departments
CREATE INDEX idx_departments_active ON departments(is_active) WHERE is_active = true;

-- Add comment
COMMENT ON TABLE departments IS 'Business departments responsible for order processing';

-- ============================================================================
-- Orders table (partitioned by month for performance)
-- ============================================================================

CREATE TABLE orders (
    order_id VARCHAR(50) NOT NULL,
    order_date TIMESTAMP WITH TIME ZONE NOT NULL,
    department_id VARCHAR(50) NOT NULL,
    status order_status NOT NULL,
    fallout_reason VARCHAR(500),
    fallout_code VARCHAR(50),
    processing_time_ms INTEGER,
    customer_id VARCHAR(50),
    order_value DECIMAL(12, 2),
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (order_id, order_date)
) PARTITION BY RANGE (order_date);

-- Create partitions for current and future months
-- Partition for May 2026
CREATE TABLE orders_2026_05 PARTITION OF orders
    FOR VALUES FROM ('2026-05-01') TO ('2026-06-01');

-- Partition for June 2026
CREATE TABLE orders_2026_06 PARTITION OF orders
    FOR VALUES FROM ('2026-06-01') TO ('2026-07-01');

-- Partition for July 2026
CREATE TABLE orders_2026_07 PARTITION OF orders
    FOR VALUES FROM ('2026-07-01') TO ('2026-08-01');

-- Partition for August 2026
CREATE TABLE orders_2026_08 PARTITION OF orders
    FOR VALUES FROM ('2026-08-01') TO ('2026-09-01');

-- Create indexes on orders table
CREATE INDEX idx_orders_order_date ON orders(order_date DESC);
CREATE INDEX idx_orders_department_id ON orders(department_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_department_status ON orders(department_id, status);
CREATE INDEX idx_orders_date_status ON orders(order_date, status);
CREATE INDEX idx_orders_fallout_code ON orders(fallout_code) WHERE status = 'FALLOUT';

-- GIN index for JSONB metadata
CREATE INDEX idx_orders_metadata ON orders USING GIN (metadata);

-- Foreign key constraint
ALTER TABLE orders ADD CONSTRAINT fk_orders_department 
    FOREIGN KEY (department_id) REFERENCES departments(department_id);

-- Check constraint
ALTER TABLE orders ADD CONSTRAINT chk_orders_fallout_reason 
    CHECK (status = 'SUCCESS' OR (status = 'FALLOUT' AND fallout_reason IS NOT NULL));

COMMENT ON TABLE orders IS 'Individual order processing records, partitioned by month';

-- ============================================================================
-- AGGREGATED TABLES (for performance)
-- ============================================================================

-- Daily KPIs aggregated table
CREATE TABLE daily_kpis (
    date DATE PRIMARY KEY,
    total_orders INTEGER NOT NULL DEFAULT 0,
    successful_orders INTEGER NOT NULL DEFAULT 0,
    fallout_orders INTEGER NOT NULL DEFAULT 0,
    success_rate DECIMAL(5, 2) GENERATED ALWAYS AS (
        CASE 
            WHEN total_orders > 0 THEN (successful_orders::DECIMAL / total_orders * 100)
            ELSE 0 
        END
    ) STORED,
    avg_processing_time_ms INTEGER,
    min_processing_time_ms INTEGER,
    max_processing_time_ms INTEGER,
    total_order_value DECIMAL(15, 2),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create index for date range queries
CREATE INDEX idx_daily_kpis_date ON daily_kpis(date DESC);

COMMENT ON TABLE daily_kpis IS 'Pre-aggregated daily KPI metrics for fast dashboard queries';

-- ============================================================================
-- Department fallouts aggregated table
CREATE TABLE department_fallouts (
    date DATE NOT NULL,
    department_id VARCHAR(50) NOT NULL,
    fallout_count INTEGER NOT NULL DEFAULT 0,
    total_orders INTEGER NOT NULL DEFAULT 0,
    fallout_rate DECIMAL(5, 2) GENERATED ALWAYS AS (
        CASE 
            WHEN total_orders > 0 THEN (fallout_count::DECIMAL / total_orders * 100)
            ELSE 0 
        END
    ) STORED,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (date, department_id),
    FOREIGN KEY (department_id) REFERENCES departments(department_id)
);

-- Create indexes
CREATE INDEX idx_dept_fallouts_date ON department_fallouts(date DESC);
CREATE INDEX idx_dept_fallouts_dept ON department_fallouts(department_id);
CREATE INDEX idx_dept_fallouts_count ON department_fallouts(fallout_count DESC);

COMMENT ON TABLE department_fallouts IS 'Daily fallout counts by department';

-- ============================================================================
-- Fallout reasons aggregated table
CREATE TABLE fallout_reasons_daily (
    date DATE NOT NULL,
    fallout_code VARCHAR(50) NOT NULL,
    fallout_reason VARCHAR(500) NOT NULL,
    occurrence_count INTEGER NOT NULL DEFAULT 0,
    department_id VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (date, fallout_code, COALESCE(department_id, 'ALL'))
);

-- Create indexes
CREATE INDEX idx_fallout_reasons_date ON fallout_reasons_daily(date DESC);
CREATE INDEX idx_fallout_reasons_count ON fallout_reasons_daily(occurrence_count DESC);
CREATE INDEX idx_fallout_reasons_dept ON fallout_reasons_daily(department_id);

COMMENT ON TABLE fallout_reasons_daily IS 'Daily aggregation of fallout reasons';

-- ============================================================================
-- USER MANAGEMENT TABLES
-- ============================================================================

-- Users table
CREATE TABLE users (
    user_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    username VARCHAR(100) NOT NULL UNIQUE,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(200),
    role user_role NOT NULL DEFAULT 'VIEWER',
    department_id VARCHAR(50),
    is_active BOOLEAN DEFAULT true,
    last_login_at TIMESTAMP WITH TIME ZONE,
    failed_login_attempts INTEGER DEFAULT 0,
    account_locked_until TIMESTAMP WITH TIME ZONE,
    mfa_enabled BOOLEAN DEFAULT false,
    mfa_secret VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (department_id) REFERENCES departments(department_id)
);

-- Create indexes
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_department ON users(department_id);
CREATE INDEX idx_users_active ON users(is_active) WHERE is_active = true;

COMMENT ON TABLE users IS 'Application users with authentication and authorization';

-- ============================================================================
-- User sessions table
CREATE TABLE user_sessions (
    session_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL,
    token_hash VARCHAR(255) NOT NULL,
    ip_address INET,
    user_agent TEXT,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    last_activity_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- Create indexes
CREATE INDEX idx_sessions_user_id ON user_sessions(user_id);
CREATE INDEX idx_sessions_token ON user_sessions(token_hash);
CREATE INDEX idx_sessions_expires ON user_sessions(expires_at);

COMMENT ON TABLE user_sessions IS 'Active user sessions for authentication';

-- ============================================================================
-- ALERTS AND NOTIFICATIONS
-- ============================================================================

-- Alert rules table
CREATE TABLE alert_rules (
    alert_rule_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    rule_name VARCHAR(200) NOT NULL,
    description TEXT,
    metric_type VARCHAR(50) NOT NULL, -- 'FALLOUT_RATE', 'DEPARTMENT_FALLOUT', 'PROCESSING_TIME'
    threshold_value DECIMAL(10, 2) NOT NULL,
    comparison_operator VARCHAR(10) NOT NULL, -- '>', '<', '>=', '<=', '='
    department_id VARCHAR(50), -- NULL means all departments
    notification_channels notification_channel[] NOT NULL,
    recipient_emails TEXT[], -- Array of email addresses
    slack_webhook_url VARCHAR(500),
    sms_phone_numbers TEXT[], -- Array of phone numbers
    is_enabled BOOLEAN DEFAULT true,
    check_frequency_minutes INTEGER DEFAULT 5,
    created_by UUID,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (department_id) REFERENCES departments(department_id),
    FOREIGN KEY (created_by) REFERENCES users(user_id)
);

-- Create indexes
CREATE INDEX idx_alert_rules_enabled ON alert_rules(is_enabled) WHERE is_enabled = true;
CREATE INDEX idx_alert_rules_department ON alert_rules(department_id);

COMMENT ON TABLE alert_rules IS 'Configurable alert rules for KPI thresholds';

-- ============================================================================
-- Alert history table
CREATE TABLE alert_history (
    alert_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    alert_rule_id UUID NOT NULL,
    status alert_status NOT NULL DEFAULT 'TRIGGERED',
    metric_value DECIMAL(10, 2) NOT NULL,
    threshold_value DECIMAL(10, 2) NOT NULL,
    message TEXT NOT NULL,
    triggered_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    resolved_at TIMESTAMP WITH TIME ZONE,
    snoozed_until TIMESTAMP WITH TIME ZONE,
    notification_sent BOOLEAN DEFAULT false,
    notification_sent_at TIMESTAMP WITH TIME ZONE,
    metadata JSONB,
    FOREIGN KEY (alert_rule_id) REFERENCES alert_rules(alert_rule_id) ON DELETE CASCADE
);

-- Create indexes
CREATE INDEX idx_alert_history_rule ON alert_history(alert_rule_id);
CREATE INDEX idx_alert_history_status ON alert_history(status);
CREATE INDEX idx_alert_history_triggered ON alert_history(triggered_at DESC);

COMMENT ON TABLE alert_history IS 'Historical record of triggered alerts';

-- ============================================================================
-- AUDIT TABLES
-- ============================================================================

-- Audit log table
CREATE TABLE audit_log (
    audit_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID,
    action VARCHAR(100) NOT NULL, -- 'LOGIN', 'LOGOUT', 'CREATE', 'UPDATE', 'DELETE', 'EXPORT'
    entity_type VARCHAR(100), -- 'ORDER', 'USER', 'ALERT_RULE', etc.
    entity_id VARCHAR(100),
    old_values JSONB,
    new_values JSONB,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE SET NULL
);

-- Create indexes
CREATE INDEX idx_audit_log_user ON audit_log(user_id);
CREATE INDEX idx_audit_log_action ON audit_log(action);
CREATE INDEX idx_audit_log_entity ON audit_log(entity_type, entity_id);
CREATE INDEX idx_audit_log_created ON audit_log(created_at DESC);

COMMENT ON TABLE audit_log IS 'Comprehensive audit trail of all system actions';

-- ============================================================================
-- CONFIGURATION TABLE
-- ============================================================================

-- System configuration table
CREATE TABLE system_config (
    config_key VARCHAR(100) PRIMARY KEY,
    config_value TEXT NOT NULL,
    description TEXT,
    data_type VARCHAR(20) DEFAULT 'STRING', -- 'STRING', 'INTEGER', 'BOOLEAN', 'JSON'
    is_sensitive BOOLEAN DEFAULT false,
    updated_by UUID,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (updated_by) REFERENCES users(user_id)
);

COMMENT ON TABLE system_config IS 'System-wide configuration settings';

-- ============================================================================
-- MATERIALIZED VIEWS (for complex queries)
-- ============================================================================

-- Materialized view for last 30 days trends
CREATE MATERIALIZED VIEW mv_last_30_days_trends AS
SELECT 
    date,
    total_orders,
    successful_orders,
    fallout_orders,
    success_rate,
    avg_processing_time_ms,
    LAG(success_rate) OVER (ORDER BY date) as prev_day_success_rate,
    success_rate - LAG(success_rate) OVER (ORDER BY date) as success_rate_change
FROM daily_kpis
WHERE date >= CURRENT_DATE - INTERVAL '30 days'
ORDER BY date DESC;

-- Create index on materialized view
CREATE INDEX idx_mv_trends_date ON mv_last_30_days_trends(date DESC);

COMMENT ON MATERIALIZED VIEW mv_last_30_days_trends IS 'Pre-calculated 30-day trends with day-over-day changes';

-- ============================================================================
-- Materialized view for department performance
CREATE MATERIALIZED VIEW mv_department_performance AS
SELECT 
    d.department_id,
    d.department_name,
    COUNT(o.order_id) as total_orders,
    COUNT(CASE WHEN o.status = 'SUCCESS' THEN 1 END) as successful_orders,
    COUNT(CASE WHEN o.status = 'FALLOUT' THEN 1 END) as fallout_orders,
    ROUND(
        COUNT(CASE WHEN o.status = 'SUCCESS' THEN 1 END)::DECIMAL / 
        NULLIF(COUNT(o.order_id), 0) * 100, 
        2
    ) as success_rate,
    AVG(o.processing_time_ms)::INTEGER as avg_processing_time_ms
FROM departments d
LEFT JOIN orders o ON d.department_id = o.department_id 
    AND o.order_date >= CURRENT_DATE - INTERVAL '7 days'
WHERE d.is_active = true
GROUP BY d.department_id, d.department_name;

-- Create index on materialized view
CREATE INDEX idx_mv_dept_perf_dept ON mv_department_performance(department_id);

COMMENT ON MATERIALIZED VIEW mv_department_performance IS 'Department performance metrics for last 7 days';

-- ============================================================================
-- FUNCTIONS
-- ============================================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to refresh materialized views
CREATE OR REPLACE FUNCTION refresh_materialized_views()
RETURNS void AS $$
BEGIN
    REFRESH MATERIALIZED VIEW CONCURRENTLY mv_last_30_days_trends;
    REFRESH MATERIALIZED VIEW CONCURRENTLY mv_department_performance;
END;
$$ LANGUAGE plpgsql;

-- Function to create monthly partition
CREATE OR REPLACE FUNCTION create_monthly_partition(partition_date DATE)
RETURNS void AS $$
DECLARE
    partition_name TEXT;
    start_date DATE;
    end_date DATE;
BEGIN
    partition_name := 'orders_' || TO_CHAR(partition_date, 'YYYY_MM');
    start_date := DATE_TRUNC('month', partition_date);
    end_date := start_date + INTERVAL '1 month';
    
    EXECUTE format(
        'CREATE TABLE IF NOT EXISTS %I PARTITION OF orders FOR VALUES FROM (%L) TO (%L)',
        partition_name, start_date, end_date
    );
END;
$$ LANGUAGE plpgsql;

-- Function to aggregate daily KPIs
CREATE OR REPLACE FUNCTION aggregate_daily_kpis(target_date DATE)
RETURNS void AS $$
BEGIN
    INSERT INTO daily_kpis (
        date,
        total_orders,
        successful_orders,
        fallout_orders,
        avg_processing_time_ms,
        min_processing_time_ms,
        max_processing_time_ms,
        total_order_value
    )
    SELECT 
        target_date,
        COUNT(*),
        COUNT(CASE WHEN status = 'SUCCESS' THEN 1 END),
        COUNT(CASE WHEN status = 'FALLOUT' THEN 1 END),
        AVG(processing_time_ms)::INTEGER,
        MIN(processing_time_ms),
        MAX(processing_time_ms),
        SUM(order_value)
    FROM orders
    WHERE DATE(order_date) = target_date
    ON CONFLICT (date) DO UPDATE SET
        total_orders = EXCLUDED.total_orders,
        successful_orders = EXCLUDED.successful_orders,
        fallout_orders = EXCLUDED.fallout_orders,
        avg_processing_time_ms = EXCLUDED.avg_processing_time_ms,
        min_processing_time_ms = EXCLUDED.min_processing_time_ms,
        max_processing_time_ms = EXCLUDED.max_processing_time_ms,
        total_order_value = EXCLUDED.total_order_value,
        updated_at = CURRENT_TIMESTAMP;
END;
$$ LANGUAGE plpgsql;

-- Function to aggregate department fallouts
CREATE OR REPLACE FUNCTION aggregate_department_fallouts(target_date DATE)
RETURNS void AS $$
BEGIN
    INSERT INTO department_fallouts (
        date,
        department_id,
        fallout_count,
        total_orders
    )
    SELECT 
        target_date,
        department_id,
        COUNT(CASE WHEN status = 'FALLOUT' THEN 1 END),
        COUNT(*)
    FROM orders
    WHERE DATE(order_date) = target_date
    GROUP BY department_id
    ON CONFLICT (date, department_id) DO UPDATE SET
        fallout_count = EXCLUDED.fallout_count,
        total_orders = EXCLUDED.total_orders,
        updated_at = CURRENT_TIMESTAMP;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- TRIGGERS
-- ============================================================================

-- Trigger to update updated_at on departments
CREATE TRIGGER trg_departments_updated_at
    BEFORE UPDATE ON departments
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Trigger to update updated_at on users
CREATE TRIGGER trg_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Trigger to update updated_at on alert_rules
CREATE TRIGGER trg_alert_rules_updated_at
    BEFORE UPDATE ON alert_rules
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- INDEXES FOR PERFORMANCE
-- ============================================================================

-- Composite indexes for common query patterns
CREATE INDEX idx_orders_date_dept_status ON orders(order_date DESC, department_id, status);
CREATE INDEX idx_orders_dept_date_status ON orders(department_id, order_date DESC, status);

-- Partial indexes for specific queries
CREATE INDEX idx_orders_recent_fallouts ON orders(order_date DESC, department_id) 
    WHERE status = 'FALLOUT' AND order_date >= CURRENT_DATE - INTERVAL '30 days';

CREATE INDEX idx_orders_recent_success ON orders(order_date DESC) 
    WHERE status = 'SUCCESS' AND order_date >= CURRENT_DATE - INTERVAL '7 days';

-- ============================================================================
-- GRANTS AND PERMISSIONS
-- ============================================================================

-- Create roles
CREATE ROLE kpi_dashboard_app;
CREATE ROLE kpi_dashboard_readonly;

-- Grant permissions to application role
GRANT SELECT, INSERT, UPDATE ON ALL TABLES IN SCHEMA public TO kpi_dashboard_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO kpi_dashboard_app;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO kpi_dashboard_app;

-- Grant read-only permissions
GRANT SELECT ON ALL TABLES IN SCHEMA public TO kpi_dashboard_readonly;
GRANT SELECT ON ALL SEQUENCES IN SCHEMA public TO kpi_dashboard_readonly;

-- ============================================================================
-- END OF SCHEMA
-- ============================================================================

-- Made with Bob
