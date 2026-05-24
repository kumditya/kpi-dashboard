# KPI Reporting Dashboard - Database Documentation

## Overview

This database schema is designed for a high-performance KPI reporting dashboard that tracks order processing metrics across multiple departments. The schema supports real-time data ingestion, efficient querying, and comprehensive reporting capabilities.

## Database Information

- **Database Engine:** PostgreSQL 14+
- **Character Set:** UTF-8
- **Timezone:** UTC (all timestamps stored in UTC)
- **Version:** 1.0
- **Last Updated:** 2026-05-21

---

## Table of Contents

1. [Schema Overview](#schema-overview)
2. [Core Tables](#core-tables)
3. [Aggregated Tables](#aggregated-tables)
4. [User Management Tables](#user-management-tables)
5. [Alert Tables](#alert-tables)
6. [Audit Tables](#audit-tables)
7. [Materialized Views](#materialized-views)
8. [Functions and Procedures](#functions-and-procedures)
9. [Indexes and Performance](#indexes-and-performance)
10. [Data Retention Policy](#data-retention-policy)
11. [Backup and Recovery](#backup-and-recovery)
12. [Setup Instructions](#setup-instructions)

---

## Schema Overview

### Entity Relationship Diagram (Conceptual)

```
┌─────────────────┐
│   departments   │
└────────┬────────┘
         │
         │ 1:N
         │
┌────────▼────────┐         ┌──────────────────┐
│     orders      │────────▶│  daily_kpis      │
│  (partitioned)  │         │  (aggregated)    │
└────────┬────────┘         └──────────────────┘
         │
         │ 1:N
         │
┌────────▼────────────────┐
│  department_fallouts    │
│     (aggregated)        │
└─────────────────────────┘

┌─────────────────┐         ┌──────────────────┐
│     users       │────────▶│  user_sessions   │
└────────┬────────┘         └──────────────────┘
         │
         │ 1:N
         │
┌────────▼────────┐         ┌──────────────────┐
│  alert_rules    │────────▶│  alert_history   │
└─────────────────┘         └──────────────────┘

┌─────────────────┐
│   audit_log     │
└─────────────────┘

┌─────────────────┐
│  system_config  │
└─────────────────┘
```

### Database Size Estimates

Based on 10,000 orders per day:

| Table | Daily Growth | Monthly Growth | Annual Growth |
|-------|--------------|----------------|---------------|
| orders | ~2 MB | ~60 MB | ~730 MB |
| daily_kpis | ~1 KB | ~30 KB | ~365 KB |
| department_fallouts | ~8 KB | ~240 KB | ~2.9 MB |
| audit_log | ~500 KB | ~15 MB | ~180 MB |
| **Total** | **~2.5 MB** | **~75 MB** | **~913 MB** |

---

## Core Tables

### 1. departments

Stores information about business departments responsible for order processing.

**Columns:**
- `department_id` (VARCHAR(50), PK): Unique department identifier
- `department_name` (VARCHAR(100), UNIQUE): Human-readable department name
- `description` (TEXT): Department description
- `manager_email` (VARCHAR(255)): Department manager's email
- `is_active` (BOOLEAN): Whether department is currently active
- `created_at`, `updated_at`: Audit timestamps
- `created_by`, `updated_by`: Audit user tracking

**Indexes:**
- Primary key on `department_id`
- Partial index on `is_active` (for active departments only)

**Sample Data:**
```sql
INSERT INTO departments (department_id, department_name, description) VALUES
('DEPT-001', 'Order Processing', 'Handles initial order intake'),
('DEPT-002', 'Payment Verification', 'Verifies payments');
```

---

### 2. orders (Partitioned Table)

Main transactional table storing individual order processing records. **Partitioned by month** for optimal performance.

**Columns:**
- `order_id` (VARCHAR(50)): Unique order identifier
- `order_date` (TIMESTAMP WITH TIME ZONE): When order was processed
- `department_id` (VARCHAR(50), FK): Department that processed the order
- `status` (order_status ENUM): 'SUCCESS' or 'FALLOUT'
- `fallout_reason` (VARCHAR(500)): Reason for fallout (required if status=FALLOUT)
- `fallout_code` (VARCHAR(50)): Standardized fallout code
- `processing_time_ms` (INTEGER): Processing time in milliseconds
- `customer_id` (VARCHAR(50)): Customer identifier
- `order_value` (DECIMAL(12,2)): Order monetary value
- `metadata` (JSONB): Additional flexible data
- `created_at`, `updated_at`: Audit timestamps

**Primary Key:** Composite key on `(order_id, order_date)`

**Partitioning Strategy:**
- Partitioned by RANGE on `order_date`
- Monthly partitions (e.g., orders_2026_05, orders_2026_06)
- Automatic partition creation via function

**Indexes:**
- `idx_orders_order_date`: B-tree on order_date (DESC)
- `idx_orders_department_id`: B-tree on department_id
- `idx_orders_status`: B-tree on status
- `idx_orders_department_status`: Composite index
- `idx_orders_date_status`: Composite index
- `idx_orders_fallout_code`: Partial index (WHERE status='FALLOUT')
- `idx_orders_metadata`: GIN index for JSONB queries

**Constraints:**
- Foreign key to `departments(department_id)`
- Check constraint: If status='FALLOUT', fallout_reason must be NOT NULL

**Sample Query:**
```sql
-- Get today's orders by department
SELECT department_id, status, COUNT(*) 
FROM orders 
WHERE order_date >= CURRENT_DATE 
GROUP BY department_id, status;
```

---

## Aggregated Tables

### 3. daily_kpis

Pre-aggregated daily metrics for fast dashboard queries.

**Columns:**
- `date` (DATE, PK): The date for aggregated metrics
- `total_orders` (INTEGER): Total orders processed
- `successful_orders` (INTEGER): Successfully processed orders
- `fallout_orders` (INTEGER): Failed orders
- `success_rate` (DECIMAL(5,2), GENERATED): Calculated success percentage
- `avg_processing_time_ms` (INTEGER): Average processing time
- `min_processing_time_ms` (INTEGER): Minimum processing time
- `max_processing_time_ms` (INTEGER): Maximum processing time
- `total_order_value` (DECIMAL(15,2)): Sum of all order values
- `created_at`, `updated_at`: Audit timestamps

**Generated Column:**
```sql
success_rate = (successful_orders / total_orders * 100)
```

**Aggregation Function:**
```sql
SELECT aggregate_daily_kpis(CURRENT_DATE);
```

**Sample Query:**
```sql
-- Get last 7 days KPIs
SELECT date, total_orders, success_rate 
FROM daily_kpis 
WHERE date >= CURRENT_DATE - INTERVAL '7 days'
ORDER BY date DESC;
```

---

### 4. department_fallouts

Daily fallout counts by department.

**Columns:**
- `date` (DATE): The date
- `department_id` (VARCHAR(50), FK): Department identifier
- `fallout_count` (INTEGER): Number of fallouts
- `total_orders` (INTEGER): Total orders for department
- `fallout_rate` (DECIMAL(5,2), GENERATED): Calculated fallout percentage
- `created_at`, `updated_at`: Audit timestamps

**Primary Key:** Composite on `(date, department_id)`

**Sample Query:**
```sql
-- Get departments with highest fallout rate today
SELECT d.department_name, df.fallout_count, df.fallout_rate
FROM department_fallouts df
JOIN departments d ON df.department_id = d.department_id
WHERE df.date = CURRENT_DATE
ORDER BY df.fallout_rate DESC
LIMIT 5;
```

---

### 5. fallout_reasons_daily

Daily aggregation of fallout reasons for root cause analysis.

**Columns:**
- `date` (DATE): The date
- `fallout_code` (VARCHAR(50)): Standardized fallout code
- `fallout_reason` (VARCHAR(500)): Fallout description
- `occurrence_count` (INTEGER): Number of occurrences
- `department_id` (VARCHAR(50), FK): Department (NULL for all)
- `created_at`, `updated_at`: Audit timestamps

**Primary Key:** Composite on `(date, fallout_code, COALESCE(department_id, 'ALL'))`

---

## User Management Tables

### 6. users

Application users with authentication and authorization.

**Columns:**
- `user_id` (UUID, PK): Unique user identifier
- `username` (VARCHAR(100), UNIQUE): Login username
- `email` (VARCHAR(255), UNIQUE): User email
- `password_hash` (VARCHAR(255)): Bcrypt hashed password
- `full_name` (VARCHAR(200)): User's full name
- `role` (user_role ENUM): 'ADMIN', 'MANAGER', 'DEPARTMENT_HEAD', 'VIEWER'
- `department_id` (VARCHAR(50), FK): Associated department (for dept heads)
- `is_active` (BOOLEAN): Account status
- `last_login_at` (TIMESTAMP): Last successful login
- `failed_login_attempts` (INTEGER): Failed login counter
- `account_locked_until` (TIMESTAMP): Account lockout expiry
- `mfa_enabled` (BOOLEAN): Multi-factor authentication status
- `mfa_secret` (VARCHAR(100)): MFA secret key
- `created_at`, `updated_at`: Audit timestamps

**Security Features:**
- Password hashing with bcrypt (cost factor 12)
- Account lockout after 5 failed attempts
- MFA support
- Session management

---

### 7. user_sessions

Active user sessions for authentication.

**Columns:**
- `session_id` (UUID, PK): Unique session identifier
- `user_id` (UUID, FK): User who owns the session
- `token_hash` (VARCHAR(255)): Hashed JWT token
- `ip_address` (INET): Client IP address
- `user_agent` (TEXT): Client user agent
- `expires_at` (TIMESTAMP): Session expiration
- `created_at`: Session creation time
- `last_activity_at`: Last activity timestamp

**Cleanup:**
- Expired sessions should be cleaned up regularly
- Recommended: Daily cleanup job

---

## Alert Tables

### 8. alert_rules

Configurable alert rules for KPI thresholds.

**Columns:**
- `alert_rule_id` (UUID, PK): Unique rule identifier
- `rule_name` (VARCHAR(200)): Human-readable rule name
- `description` (TEXT): Rule description
- `metric_type` (VARCHAR(50)): Type of metric to monitor
- `threshold_value` (DECIMAL(10,2)): Threshold value
- `comparison_operator` (VARCHAR(10)): '>', '<', '>=', '<=', '='
- `department_id` (VARCHAR(50), FK): Specific department (NULL for all)
- `notification_channels` (notification_channel[]): Array of channels
- `recipient_emails` (TEXT[]): Array of email addresses
- `slack_webhook_url` (VARCHAR(500)): Slack webhook URL
- `sms_phone_numbers` (TEXT[]): Array of phone numbers
- `is_enabled` (BOOLEAN): Rule status
- `check_frequency_minutes` (INTEGER): How often to check
- `created_by` (UUID, FK): User who created the rule
- `created_at`, `updated_at`: Audit timestamps

**Metric Types:**
- `FALLOUT_RATE`: Overall fallout percentage
- `DEPARTMENT_FALLOUT`: Department-specific fallout count
- `PROCESSING_TIME`: Average processing time

---

### 9. alert_history

Historical record of triggered alerts.

**Columns:**
- `alert_id` (UUID, PK): Unique alert instance
- `alert_rule_id` (UUID, FK): Associated rule
- `status` (alert_status ENUM): 'ACTIVE', 'TRIGGERED', 'RESOLVED', 'SNOOZED'
- `metric_value` (DECIMAL(10,2)): Actual metric value
- `threshold_value` (DECIMAL(10,2)): Threshold that was breached
- `message` (TEXT): Alert message
- `triggered_at` (TIMESTAMP): When alert triggered
- `resolved_at` (TIMESTAMP): When alert resolved
- `snoozed_until` (TIMESTAMP): Snooze expiry
- `notification_sent` (BOOLEAN): Whether notification was sent
- `notification_sent_at` (TIMESTAMP): When notification sent
- `metadata` (JSONB): Additional alert data

---

## Audit Tables

### 10. audit_log

Comprehensive audit trail of all system actions.

**Columns:**
- `audit_id` (UUID, PK): Unique audit entry
- `user_id` (UUID, FK): User who performed action
- `action` (VARCHAR(100)): Action type
- `entity_type` (VARCHAR(100)): Type of entity affected
- `entity_id` (VARCHAR(100)): ID of affected entity
- `old_values` (JSONB): Previous values
- `new_values` (JSONB): New values
- `ip_address` (INET): Client IP
- `user_agent` (TEXT): Client user agent
- `created_at` (TIMESTAMP): When action occurred

**Action Types:**
- LOGIN, LOGOUT
- CREATE, UPDATE, DELETE
- EXPORT, IMPORT
- CONFIG_CHANGE

---

### 11. system_config

System-wide configuration settings.

**Columns:**
- `config_key` (VARCHAR(100), PK): Configuration key
- `config_value` (TEXT): Configuration value
- `description` (TEXT): What this config controls
- `data_type` (VARCHAR(20)): 'STRING', 'INTEGER', 'BOOLEAN', 'JSON'
- `is_sensitive` (BOOLEAN): Whether value is sensitive
- `updated_by` (UUID, FK): Last user to update
- `created_at`, `updated_at`: Audit timestamps

---

## Materialized Views

### 12. mv_last_30_days_trends

Pre-calculated 30-day trends with day-over-day changes.

**Refresh Strategy:** Daily at midnight

**Query:**
```sql
SELECT * FROM mv_last_30_days_trends ORDER BY date DESC;
```

---

### 13. mv_department_performance

Department performance metrics for last 7 days.

**Refresh Strategy:** Hourly

**Query:**
```sql
SELECT * FROM mv_department_performance 
ORDER BY fallout_orders DESC;
```

---

## Functions and Procedures

### aggregate_daily_kpis(target_date DATE)

Aggregates order data into daily_kpis table for specified date.

**Usage:**
```sql
SELECT aggregate_daily_kpis(CURRENT_DATE);
```

---

### aggregate_department_fallouts(target_date DATE)

Aggregates department fallouts for specified date.

**Usage:**
```sql
SELECT aggregate_department_fallouts(CURRENT_DATE);
```

---

### create_monthly_partition(partition_date DATE)

Creates a new monthly partition for the orders table.

**Usage:**
```sql
SELECT create_monthly_partition('2026-09-01');
```

---

### refresh_materialized_views()

Refreshes all materialized views concurrently.

**Usage:**
```sql
SELECT refresh_materialized_views();
```

---

## Indexes and Performance

### Index Strategy

1. **Primary Keys:** All tables have appropriate primary keys
2. **Foreign Keys:** Indexed for join performance
3. **Composite Indexes:** For common multi-column queries
4. **Partial Indexes:** For filtered queries (e.g., active records only)
5. **GIN Indexes:** For JSONB and array columns

### Query Performance Targets

- Dashboard load: < 2 seconds
- API response: < 200ms (95th percentile)
- Aggregation job: < 5 minutes
- Report generation: < 10 seconds

### Performance Monitoring

```sql
-- Check slow queries
SELECT query, mean_exec_time, calls 
FROM pg_stat_statements 
ORDER BY mean_exec_time DESC 
LIMIT 10;

-- Check index usage
SELECT schemaname, tablename, indexname, idx_scan 
FROM pg_stat_user_indexes 
WHERE idx_scan = 0;
```

---

## Data Retention Policy

### Retention Periods

| Data Type | Retention Period | Archive Strategy |
|-----------|------------------|------------------|
| Orders (raw) | 2 years | Move to cold storage |
| Daily KPIs | Indefinite | Keep in database |
| Audit logs | 7 years | Compliance requirement |
| User sessions | 30 days | Auto-cleanup |
| Alert history | 1 year | Archive old alerts |

### Cleanup Jobs

```sql
-- Clean up expired sessions (run daily)
DELETE FROM user_sessions WHERE expires_at < CURRENT_TIMESTAMP;

-- Archive old orders (run monthly)
-- Move orders older than 2 years to archive table
```

---

## Backup and Recovery

### Backup Strategy

1. **Full Backup:** Daily at 2:00 AM UTC
2. **Incremental Backup:** Every 6 hours
3. **WAL Archiving:** Continuous
4. **Retention:** 30 days of backups

### Backup Commands

```bash
# Full backup
pg_dump -h localhost -U postgres -d kpi_dashboard -F c -f backup_$(date +%Y%m%d).dump

# Restore
pg_restore -h localhost -U postgres -d kpi_dashboard backup_20260521.dump
```

### Point-in-Time Recovery

Enabled via WAL archiving. Can restore to any point within retention period.

---

## Setup Instructions

### 1. Prerequisites

- PostgreSQL 14 or higher
- Sufficient disk space (estimate: 1GB per year for 10K orders/day)
- Database user with CREATE privileges

### 2. Create Database

```bash
createdb -U postgres kpi_dashboard
```

### 3. Run Schema Script

```bash
psql -U postgres -d kpi_dashboard -f database/schema.sql
```

### 4. Load Seed Data (Optional)

```bash
psql -U postgres -d kpi_dashboard -f database/seed_data.sql
```

### 5. Verify Installation

```sql
-- Check tables
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'public';

-- Check data
SELECT COUNT(*) FROM orders;
SELECT COUNT(*) FROM departments;
```

### 6. Set Up Scheduled Jobs

```bash
# Add to crontab for daily aggregation
0 0 * * * psql -U postgres -d kpi_dashboard -c "SELECT aggregate_daily_kpis(CURRENT_DATE);"

# Refresh materialized views hourly
0 * * * * psql -U postgres -d kpi_dashboard -c "SELECT refresh_materialized_views();"
```

---

## Maintenance Tasks

### Daily
- Run aggregation jobs
- Clean up expired sessions
- Monitor disk space

### Weekly
- Analyze query performance
- Review slow queries
- Check index usage

### Monthly
- Create new partitions (if needed)
- Archive old data
- Vacuum and analyze tables
- Review and optimize indexes

### Quarterly
- Review data retention policy
- Update statistics
- Performance tuning
- Capacity planning

---

## Troubleshooting

### Common Issues

**Issue:** Slow dashboard queries
**Solution:** 
- Check if materialized views are up to date
- Verify indexes are being used (EXPLAIN ANALYZE)
- Consider adding more indexes for specific queries

**Issue:** Partition not found error
**Solution:**
- Create missing partition: `SELECT create_monthly_partition('YYYY-MM-01');`

**Issue:** High disk usage
**Solution:**
- Run VACUUM FULL on large tables
- Archive old data
- Check for bloated indexes

---

## Contact and Support

For database-related questions or issues:
- **DBA Team:** dba@company.com
- **Documentation:** [Internal Wiki Link]
- **Slack Channel:** #kpi-dashboard-support

---

**Document Version:** 1.0  
**Last Updated:** 2026-05-21  
**Next Review:** 2026-06-21