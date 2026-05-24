-- ============================================================================
-- Migration: 001_initial_schema
-- Description: Initial database schema for KPI Reporting Dashboard
-- Author: Solution Architect Team
-- Date: 2026-05-21
-- ============================================================================

-- This migration creates the complete initial schema
-- Run this file to set up a new database from scratch

\echo 'Starting migration 001_initial_schema...'

-- Include the main schema file
\i ../schema.sql

\echo 'Migration 001_initial_schema completed successfully!'
\echo 'Database schema is ready.'
\echo ''
\echo 'Next steps:'
\echo '1. Run seed_data.sql to populate with sample data (optional)'
\echo '2. Create application database user and grant permissions'
\echo '3. Configure connection pooling'
\echo '4. Set up scheduled jobs for aggregations'

-- Made with Bob
