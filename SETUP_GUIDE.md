# KPI Dashboard - Complete Setup Guide

This guide will walk you through setting up the KPI Reporting Dashboard from scratch.

## 📋 Table of Contents

1. [Prerequisites](#prerequisites)
2. [Quick Start with Docker](#quick-start-with-docker)
3. [Manual Setup](#manual-setup)
4. [Database Setup](#database-setup)
5. [Backend Setup](#backend-setup)
6. [Frontend Setup](#frontend-setup)
7. [Verification](#verification)
8. [Troubleshooting](#troubleshooting)

---

## Prerequisites

### Required Software

- **Node.js** 18+ and npm 9+
  ```bash
  node --version  # Should be v18.0.0 or higher
  npm --version   # Should be 9.0.0 or higher
  ```

- **PostgreSQL** 14+
  ```bash
  psql --version  # Should be 14.0 or higher
  ```

- **Git**
  ```bash
  git --version
  ```

### Optional (for Docker setup)

- **Docker** 20+
  ```bash
  docker --version
  ```

- **Docker Compose** 2+
  ```bash
  docker-compose --version
  ```

---

## Quick Start with Docker

The fastest way to get started is using Docker Compose.

### Step 1: Clone the Repository

```bash
git clone <repository-url>
cd kpi-dashboard
```

### Step 2: Start All Services

```bash
# Start all services (database, backend, frontend)
docker-compose up -d

# View logs
docker-compose logs -f

# Check service status
docker-compose ps
```

### Step 3: Access the Application

- **Frontend**: http://localhost:3001
- **Backend API**: http://localhost:3000
- **API Documentation**: http://localhost:3000/api-docs
- **PgAdmin** (optional): http://localhost:5050

### Step 4: Login

Use one of the default accounts:

| Username | Password | Role |
|----------|----------|------|
| admin | Password123! | ADMIN |
| sarah.manager | Password123! | MANAGER |
| alice.dept | Password123! | DEPARTMENT_HEAD |

### Stop Services

```bash
docker-compose down

# To remove volumes as well
docker-compose down -v
```

---

## Manual Setup

If you prefer to run services individually without Docker.

### Step 1: Clone Repository

```bash
git clone <repository-url>
cd kpi-dashboard
```

---

## Database Setup

### Step 1: Install PostgreSQL

**Ubuntu/Debian:**
```bash
sudo apt update
sudo apt install postgresql postgresql-contrib
```

**macOS (using Homebrew):**
```bash
brew install postgresql@14
brew services start postgresql@14
```

**Windows:**
Download and install from [PostgreSQL Downloads](https://www.postgresql.org/download/windows/)

### Step 2: Create Database

```bash
# Switch to postgres user (Linux/macOS)
sudo -u postgres psql

# Or connect directly (Windows/macOS)
psql -U postgres
```

In PostgreSQL shell:
```sql
-- Create database
CREATE DATABASE kpi_dashboard;

-- Create user
CREATE USER kpi_user WITH PASSWORD 'kpi_password';

-- Grant privileges
GRANT ALL PRIVILEGES ON DATABASE kpi_dashboard TO kpi_user;

-- Exit
\q
```

### Step 3: Run Schema

```bash
# Navigate to database directory
cd database

# Run schema script
psql -U kpi_user -d kpi_dashboard -f schema.sql

# Load seed data (optional, for development)
psql -U kpi_user -d kpi_dashboard -f seed_data.sql
```

### Step 4: Verify Database

```bash
psql -U kpi_user -d kpi_dashboard

# In psql shell
\dt  # List tables
SELECT COUNT(*) FROM departments;  # Should return 8
SELECT COUNT(*) FROM orders;       # Should return ~9000 (if seed data loaded)
\q
```

---

## Backend Setup

### Step 1: Navigate to Backend Directory

```bash
cd backend
```

### Step 2: Install Dependencies

```bash
npm install
```

### Step 3: Configure Environment

```bash
# Copy example env file
cp .env.example .env

# Edit .env file with your settings
nano .env  # or use your preferred editor
```

**Important settings to update:**
```env
DATABASE_URL=postgresql://kpi_user:kpi_password@localhost:5432/kpi_dashboard
JWT_SECRET=your-super-secret-key-change-this
CORS_ORIGIN=http://localhost:3001
```

### Step 4: Build TypeScript

```bash
npm run build
```

### Step 5: Start Backend

**Development mode (with hot reload):**
```bash
npm run dev
```

**Production mode:**
```bash
npm start
```

### Step 6: Verify Backend

Open browser or use curl:
```bash
# Health check
curl http://localhost:3000/health

# Should return: {"status":"ok","timestamp":"..."}
```

---

## Frontend Setup

### Step 1: Navigate to Frontend Directory

```bash
cd frontend
```

### Step 2: Install Dependencies

```bash
npm install
```

### Step 3: Configure Environment

```bash
# Copy example env file
cp .env.example .env

# Edit .env file
nano .env
```

**Important settings:**
```env
REACT_APP_API_URL=http://localhost:3000/api/v1
REACT_APP_REFRESH_INTERVAL=300000
```

### Step 4: Start Frontend

**Development mode:**
```bash
npm start
```

The app will open at http://localhost:3001

**Production build:**
```bash
npm run build

# Serve the build folder with a static server
npx serve -s build -p 3001
```

---

## Verification

### 1. Check All Services

```bash
# Backend health
curl http://localhost:3000/health

# Database connection
curl http://localhost:3000/health/db

# Frontend (should return HTML)
curl http://localhost:3001
```

### 2. Test API Endpoints

```bash
# Get departments
curl http://localhost:3000/api/v1/departments

# Get daily KPIs (requires authentication)
curl -H "Authorization: Bearer <token>" \
     http://localhost:3000/api/v1/kpis/daily
```

### 3. Login to Dashboard

1. Open http://localhost:3001
2. Login with: `admin` / `Password123!`
3. You should see the dashboard with sample data

### 4. Verify Data

- Check that charts are displaying
- Verify date range filter works
- Test department filter
- Try exporting data

---

## Troubleshooting

### Database Connection Issues

**Error: "ECONNREFUSED" or "Connection refused"**

```bash
# Check if PostgreSQL is running
sudo systemctl status postgresql  # Linux
brew services list                # macOS

# Start PostgreSQL if not running
sudo systemctl start postgresql   # Linux
brew services start postgresql@14 # macOS
```

**Error: "password authentication failed"**

- Verify credentials in `.env` file
- Check PostgreSQL `pg_hba.conf` for authentication method
- Try resetting password:
  ```sql
  ALTER USER kpi_user WITH PASSWORD 'new_password';
  ```

### Backend Issues

**Error: "Cannot find module"**

```bash
# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install
```

**Error: "Port 3000 already in use"**

```bash
# Find process using port 3000
lsof -i :3000  # macOS/Linux
netstat -ano | findstr :3000  # Windows

# Kill the process or change PORT in .env
```

**TypeScript compilation errors**

```bash
# Clean build
rm -rf dist
npm run build
```

### Frontend Issues

**Error: "Module not found"**

```bash
# Clear cache and reinstall
rm -rf node_modules package-lock.json
npm cache clean --force
npm install
```

**Error: "CORS policy"**

- Verify `CORS_ORIGIN` in backend `.env` matches frontend URL
- Check that backend is running
- Clear browser cache

**Blank page or white screen**

- Check browser console for errors
- Verify `REACT_APP_API_URL` in frontend `.env`
- Check that backend API is accessible

### Docker Issues

**Error: "Cannot connect to Docker daemon"**

```bash
# Start Docker
sudo systemctl start docker  # Linux
# Or start Docker Desktop on macOS/Windows
```

**Error: "Port already allocated"**

```bash
# Stop conflicting services
docker-compose down

# Or change ports in docker-compose.yml
```

**Container keeps restarting**

```bash
# Check logs
docker-compose logs backend
docker-compose logs frontend

# Check container status
docker-compose ps
```

### Performance Issues

**Slow queries**

```sql
-- Check for missing indexes
SELECT schemaname, tablename, indexname 
FROM pg_stat_user_indexes 
WHERE idx_scan = 0;

-- Analyze tables
ANALYZE orders;
ANALYZE daily_kpis;
```

**High memory usage**

- Check connection pool settings in backend
- Verify no memory leaks in application
- Monitor with: `docker stats` (if using Docker)

---

## Next Steps

After successful setup:

1. **Review Documentation**
   - Read [USER_STORIES.md](USER_STORIES.md) for features
   - Check [database/README.md](database/README.md) for schema details
   - Review API documentation at http://localhost:3000/api-docs

2. **Customize Configuration**
   - Update email settings for alerts
   - Configure Slack webhooks
   - Set up monitoring (Prometheus/Grafana)

3. **Development**
   - Create feature branches
   - Follow commit conventions
   - Write tests for new features

4. **Production Deployment**
   - Review [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)
   - Set up CI/CD pipeline
   - Configure production environment variables

---

## Useful Commands

### Database

```bash
# Backup database
pg_dump -U kpi_user kpi_dashboard > backup.sql

# Restore database
psql -U kpi_user kpi_dashboard < backup.sql

# Connect to database
psql -U kpi_user -d kpi_dashboard

# Run aggregation manually
psql -U kpi_user -d kpi_dashboard -c "SELECT aggregate_daily_kpis(CURRENT_DATE);"
```

### Backend

```bash
# Run tests
npm test

# Run tests with coverage
npm run test:coverage

# Lint code
npm run lint

# Format code
npm run format

# Type check
npm run typecheck
```

### Frontend

```bash
# Run tests
npm test

# Build for production
npm run build

# Analyze bundle size
npm run analyze

# Lint code
npm run lint
```

### Docker

```bash
# View logs
docker-compose logs -f [service-name]

# Restart service
docker-compose restart [service-name]

# Execute command in container
docker-compose exec backend sh
docker-compose exec postgres psql -U kpi_user -d kpi_dashboard

# Remove all containers and volumes
docker-compose down -v
```

---

## Support

If you encounter issues not covered in this guide:

1. Check the [GitHub Issues](link-to-issues)
2. Review the [FAQ](link-to-faq)
3. Contact the team on Slack: #kpi-dashboard-support
4. Email: support@company.com

---

**Last Updated:** 2026-05-21  
**Version:** 1.0.0