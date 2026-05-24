-- ============================================================================
-- KPI Reporting Dashboard - Seed Data
-- Purpose: Initial data for development and testing
-- Version: 1.0
-- Created: 2026-05-21
-- ============================================================================

-- ============================================================================
-- DEPARTMENTS
-- ============================================================================

INSERT INTO departments (department_id, department_name, description, manager_email, is_active) VALUES
('DEPT-001', 'Order Processing', 'Handles initial order intake and validation', 'manager.orderprocessing@company.com', true),
('DEPT-002', 'Payment Verification', 'Verifies payment methods and processes transactions', 'manager.payment@company.com', true),
('DEPT-003', 'Inventory Management', 'Manages stock levels and availability', 'manager.inventory@company.com', true),
('DEPT-004', 'Shipping & Logistics', 'Coordinates order fulfillment and delivery', 'manager.shipping@company.com', true),
('DEPT-005', 'Customer Service', 'Handles customer inquiries and issues', 'manager.customerservice@company.com', true),
('DEPT-006', 'Quality Assurance', 'Reviews and validates order quality', 'manager.qa@company.com', true),
('DEPT-007', 'Returns Processing', 'Manages product returns and refunds', 'manager.returns@company.com', true),
('DEPT-008', 'Fraud Detection', 'Monitors and prevents fraudulent orders', 'manager.fraud@company.com', true)
ON CONFLICT (department_id) DO NOTHING;

-- ============================================================================
-- USERS
-- ============================================================================

-- Password for all test users: "Password123!" (hashed with bcrypt)
-- In production, use proper password hashing
INSERT INTO users (username, email, password_hash, full_name, role, department_id, is_active, mfa_enabled) VALUES
-- Admin users
('admin', 'admin@company.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5NU7qXqKqKqKq', 'System Administrator', 'ADMIN', NULL, true, true),
('john.admin', 'john.admin@company.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5NU7qXqKqKqKq', 'John Admin', 'ADMIN', NULL, true, false),

-- Manager users
('sarah.manager', 'sarah.manager@company.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5NU7qXqKqKqKq', 'Sarah Manager', 'MANAGER', NULL, true, false),
('mike.manager', 'mike.manager@company.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5NU7qXqKqKqKq', 'Mike Manager', 'MANAGER', NULL, true, false),

-- Department heads
('alice.dept', 'alice.dept@company.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5NU7qXqKqKqKq', 'Alice Department Head', 'DEPARTMENT_HEAD', 'DEPT-001', true, false),
('bob.dept', 'bob.dept@company.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5NU7qXqKqKqKq', 'Bob Department Head', 'DEPARTMENT_HEAD', 'DEPT-002', true, false),
('carol.dept', 'carol.dept@company.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5NU7qXqKqKqKq', 'Carol Department Head', 'DEPARTMENT_HEAD', 'DEPT-003', true, false),

-- Viewers
('viewer1', 'viewer1@company.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5NU7qXqKqKqKq', 'Viewer One', 'VIEWER', NULL, true, false),
('viewer2', 'viewer2@company.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5NU7qXqKqKqKq', 'Viewer Two', 'VIEWER', NULL, true, false)
ON CONFLICT (username) DO NOTHING;

-- ============================================================================
-- SYSTEM CONFIGURATION
-- ============================================================================

INSERT INTO system_config (config_key, config_value, description, data_type, is_sensitive) VALUES
('dashboard.refresh_interval_seconds', '300', 'Auto-refresh interval for dashboard in seconds', 'INTEGER', false),
('dashboard.default_date_range_days', '7', 'Default date range for dashboard views', 'INTEGER', false),
('alerts.check_frequency_minutes', '5', 'How often to check alert rules', 'INTEGER', false),
('alerts.max_notifications_per_hour', '10', 'Maximum alert notifications per hour per rule', 'INTEGER', false),
('data.retention_days', '730', 'Number of days to retain order data (2 years)', 'INTEGER', false),
('api.rate_limit_per_minute', '100', 'API rate limit per client per minute', 'INTEGER', false),
('session.timeout_minutes', '30', 'User session timeout in minutes', 'INTEGER', false),
('session.max_concurrent_sessions', '3', 'Maximum concurrent sessions per user', 'INTEGER', false),
('export.max_rows', '100000', 'Maximum rows allowed in data export', 'INTEGER', false),
('aggregation.run_time', '00:00:00', 'Time to run daily aggregation job (HH:MM:SS)', 'STRING', false)
ON CONFLICT (config_key) DO NOTHING;

-- ============================================================================
-- SAMPLE ALERT RULES
-- ============================================================================

-- Get admin user ID for created_by
DO $$
DECLARE
    admin_user_id UUID;
BEGIN
    SELECT user_id INTO admin_user_id FROM users WHERE username = 'admin' LIMIT 1;
    
    -- High fallout rate alert
    INSERT INTO alert_rules (
        rule_name,
        description,
        metric_type,
        threshold_value,
        comparison_operator,
        department_id,
        notification_channels,
        recipient_emails,
        is_enabled,
        check_frequency_minutes,
        created_by
    ) VALUES
    (
        'High Overall Fallout Rate',
        'Alert when overall fallout rate exceeds 10%',
        'FALLOUT_RATE',
        10.00,
        '>',
        NULL,
        ARRAY['EMAIL', 'SLACK']::notification_channel[],
        ARRAY['alerts@company.com', 'manager@company.com'],
        true,
        5,
        admin_user_id
    ),
    (
        'Critical Fallout Rate',
        'Critical alert when fallout rate exceeds 20%',
        'FALLOUT_RATE',
        20.00,
        '>',
        NULL,
        ARRAY['EMAIL', 'SLACK', 'SMS']::notification_channel[],
        ARRAY['critical@company.com', 'ceo@company.com'],
        true,
        5,
        admin_user_id
    ),
    (
        'Payment Department High Fallouts',
        'Alert when payment department has more than 50 fallouts',
        'DEPARTMENT_FALLOUT',
        50.00,
        '>',
        'DEPT-002',
        ARRAY['EMAIL']::notification_channel[],
        ARRAY['manager.payment@company.com'],
        true,
        5,
        admin_user_id
    ),
    (
        'Slow Processing Time',
        'Alert when average processing time exceeds 5 seconds',
        'PROCESSING_TIME',
        5000.00,
        '>',
        NULL,
        ARRAY['EMAIL']::notification_channel[],
        ARRAY['tech-team@company.com'],
        true,
        15,
        admin_user_id
    )
    ON CONFLICT DO NOTHING;
END $$;

-- ============================================================================
-- SAMPLE ORDERS DATA (Last 30 days)
-- ============================================================================

-- Generate sample orders for the last 30 days
DO $$
DECLARE
    current_date DATE := CURRENT_DATE;
    days_back INTEGER;
    orders_per_day INTEGER;
    dept_id VARCHAR(50);
    order_num INTEGER;
    order_status order_status;
    fallout_reasons TEXT[] := ARRAY[
        'Payment validation failed',
        'Insufficient inventory',
        'Invalid shipping address',
        'Fraud detection triggered',
        'Customer credit limit exceeded',
        'Product discontinued',
        'Shipping restrictions apply',
        'Payment gateway timeout'
    ];
    fallout_codes TEXT[] := ARRAY[
        'PAY-001',
        'INV-001',
        'SHIP-001',
        'FRAUD-001',
        'CREDIT-001',
        'PROD-001',
        'SHIP-002',
        'PAY-002'
    ];
    departments TEXT[] := ARRAY['DEPT-001', 'DEPT-002', 'DEPT-003', 'DEPT-004', 'DEPT-005', 'DEPT-006', 'DEPT-007', 'DEPT-008'];
BEGIN
    -- Loop through last 30 days
    FOR days_back IN 0..29 LOOP
        current_date := CURRENT_DATE - days_back;
        
        -- Generate 100-500 orders per day (random)
        orders_per_day := 100 + floor(random() * 400)::INTEGER;
        
        FOR order_num IN 1..orders_per_day LOOP
            -- Random department
            dept_id := departments[1 + floor(random() * array_length(departments, 1))::INTEGER];
            
            -- 90% success rate, 10% fallout
            IF random() < 0.90 THEN
                order_status := 'SUCCESS';
                
                INSERT INTO orders (
                    order_id,
                    order_date,
                    department_id,
                    status,
                    processing_time_ms,
                    customer_id,
                    order_value
                ) VALUES (
                    'ORD-' || TO_CHAR(current_date, 'YYYYMMDD') || '-' || LPAD(order_num::TEXT, 6, '0'),
                    current_date + (random() * INTERVAL '24 hours'),
                    dept_id,
                    order_status,
                    500 + floor(random() * 3000)::INTEGER,
                    'CUST-' || LPAD(floor(random() * 10000)::TEXT, 5, '0'),
                    50.00 + (random() * 950.00)
                );
            ELSE
                order_status := 'FALLOUT';
                
                INSERT INTO orders (
                    order_id,
                    order_date,
                    department_id,
                    status,
                    fallout_reason,
                    fallout_code,
                    processing_time_ms,
                    customer_id,
                    order_value
                ) VALUES (
                    'ORD-' || TO_CHAR(current_date, 'YYYYMMDD') || '-' || LPAD(order_num::TEXT, 6, '0'),
                    current_date + (random() * INTERVAL '24 hours'),
                    dept_id,
                    order_status,
                    fallout_reasons[1 + floor(random() * array_length(fallout_reasons, 1))::INTEGER],
                    fallout_codes[1 + floor(random() * array_length(fallout_codes, 1))::INTEGER],
                    500 + floor(random() * 3000)::INTEGER,
                    'CUST-' || LPAD(floor(random() * 10000)::TEXT, 5, '0'),
                    50.00 + (random() * 950.00)
                );
            END IF;
        END LOOP;
        
        -- Aggregate daily KPIs for this date
        PERFORM aggregate_daily_kpis(current_date);
        PERFORM aggregate_department_fallouts(current_date);
        
    END LOOP;
    
    RAISE NOTICE 'Generated sample orders for last 30 days';
END $$;

-- ============================================================================
-- REFRESH MATERIALIZED VIEWS
-- ============================================================================

REFRESH MATERIALIZED VIEW mv_last_30_days_trends;
REFRESH MATERIALIZED VIEW mv_department_performance;

-- ============================================================================
-- VERIFY DATA
-- ============================================================================

-- Display summary of seeded data
DO $$
DECLARE
    dept_count INTEGER;
    user_count INTEGER;
    order_count INTEGER;
    alert_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO dept_count FROM departments;
    SELECT COUNT(*) INTO user_count FROM users;
    SELECT COUNT(*) INTO order_count FROM orders;
    SELECT COUNT(*) INTO alert_count FROM alert_rules;
    
    RAISE NOTICE '===========================================';
    RAISE NOTICE 'Seed Data Summary:';
    RAISE NOTICE '===========================================';
    RAISE NOTICE 'Departments: %', dept_count;
    RAISE NOTICE 'Users: %', user_count;
    RAISE NOTICE 'Orders: %', order_count;
    RAISE NOTICE 'Alert Rules: %', alert_count;
    RAISE NOTICE '===========================================';
END $$;

-- ============================================================================
-- END OF SEED DATA
-- ============================================================================

-- Made with Bob
