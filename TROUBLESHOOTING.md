# 🔧 Troubleshooting Guide - "Firefox can't connect to localhost:5000"

## Problem: Cannot Connect to Backend Server

### Root Cause
The backend server is not running because:
1. ❌ Dependencies are not installed
2. ❌ Server hasn't been started
3. ❌ Database might not be configured

---

## ✅ Solution: Step-by-Step Fix

### Step 1: Install Backend Dependencies

Open a terminal in your project root and run:

```powershell
cd backend
npm install
```

**This will install all required packages:**
- express, cors, helmet
- pg (PostgreSQL client)
- jsonwebtoken, bcrypt
- joi (validation)
- winston (logging)
- csv-writer, exceljs, pdfkit (report generation)
- And all TypeScript types

**Expected output:**
```
added 200+ packages in 30s
```

### Step 2: Setup Environment File

```powershell
# Still in backend directory
copy .env.example .env
```

**Edit the `.env` file** with your settings:

```env
NODE_ENV=development
PORT=5000

# Database - Update these with your PostgreSQL credentials
DB_HOST=localhost
DB_PORT=5432
DB_NAME=kpi_dashboard
DB_USER=postgres
DB_PASSWORD=your_postgres_password

# JWT Secrets - Change these!
JWT_SECRET=your-super-secret-jwt-key-min-32-chars
JWT_REFRESH_SECRET=your-super-secret-refresh-key-min-32-chars
JWT_EXPIRES_IN=1h
JWT_REFRESH_EXPIRES_IN=7d

# CORS
CORS_ORIGIN=http://localhost:3000
```

### Step 3: Setup PostgreSQL Database

**Option A: Using Docker (Recommended)**

```powershell
# From project root
docker-compose up -d postgres
```

Wait 10 seconds for PostgreSQL to start, then:

```powershell
cd backend
npm run migrate
```

**Option B: Using Local PostgreSQL**

```powershell
# Open PostgreSQL command line
psql -U postgres

# Create database
CREATE DATABASE kpi_dashboard;
\q

# Run migrations
cd backend
npm run migrate
```

### Step 4: Start the Backend Server

```powershell
# In backend directory
npm run dev
```

**Expected output:**
```
[INFO] Server running on port 5000
[INFO] Database connected successfully
```

### Step 5: Verify Server is Running

Open a new terminal and test:

```powershell
curl http://localhost:5000/health
```

**Expected response:**
```json
{
  "status": "ok",
  "timestamp": "2024-01-23T10:30:00.000Z"
}
```

Or open in browser: `http://localhost:5000/health`

---

## 🔍 Common Issues & Solutions

### Issue 1: "npm: command not found"

**Solution:** Install Node.js
1. Download from: https://nodejs.org/
2. Install LTS version (18.x or higher)
3. Restart terminal
4. Verify: `node --version` and `npm --version`

### Issue 2: "Cannot find module 'express'"

**Solution:** Dependencies not installed
```powershell
cd backend
npm install
```

### Issue 3: "ECONNREFUSED - connect to database"

**Solution:** PostgreSQL not running

**Check if PostgreSQL is running:**
```powershell
# If using Docker
docker ps

# If using local PostgreSQL
Get-Service postgresql*
```

**Start PostgreSQL:**
```powershell
# Docker
docker-compose up -d postgres

# Local PostgreSQL (Windows)
Start-Service postgresql-x64-14
```

### Issue 4: "Port 5000 already in use"

**Solution:** Another process is using port 5000

**Find and kill the process:**
```powershell
# Find process using port 5000
netstat -ano | findstr :5000

# Kill the process (replace PID with actual process ID)
taskkill /PID <PID> /F
```

**Or change the port:**
Edit `backend/.env`:
```env
PORT=5001
```

Then update frontend config `frontend/.env`:
```env
REACT_APP_API_URL=http://localhost:5001/api/v1
```

### Issue 5: "Migration failed"

**Solution:** Database connection issue

**Check database credentials in `.env`:**
```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=kpi_dashboard
DB_USER=postgres
DB_PASSWORD=your_actual_password
```

**Test database connection:**
```powershell
psql -h localhost -U postgres -d kpi_dashboard
```

### Issue 6: TypeScript Errors

**Solution:** These are expected before `npm install`

After running `npm install`, TypeScript errors will disappear.

### Issue 7: "CORS Error" in Browser

**Solution:** Backend CORS not configured

**Check `backend/.env`:**
```env
CORS_ORIGIN=http://localhost:3000
```

**Restart backend server** after changing .env

---

## 🚀 Quick Start Commands (Copy-Paste)

### Complete Setup (First Time)

```powershell
# 1. Install backend dependencies
cd backend
npm install

# 2. Setup environment
copy .env.example .env
# Edit .env with your settings

# 3. Start PostgreSQL (Docker)
cd ..
docker-compose up -d postgres

# 4. Wait 10 seconds, then run migrations
timeout /t 10
cd backend
npm run migrate

# 5. Start backend server
npm run dev
```

### Daily Startup (After Initial Setup)

```powershell
# Terminal 1 - Backend
cd backend
npm run dev

# Terminal 2 - Frontend (in a new terminal)
cd frontend
npm start
```

---

## 🧪 Testing the Backend

### Test 1: Health Check
```powershell
curl http://localhost:5000/health
```

### Test 2: API Health
```powershell
curl http://localhost:5000/api/v1/health
```

### Test 3: Login
```powershell
curl -X POST http://localhost:5000/api/v1/auth/login `
  -H "Content-Type: application/json" `
  -d '{\"email\":\"admin@example.com\",\"password\":\"Admin@123\"}'
```

### Test 4: Get Orders (after login)
```powershell
# Replace YOUR_TOKEN with token from login
curl http://localhost:5000/api/v1/orders `
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

## 📊 Checking Server Status

### Is Backend Running?
```powershell
# Check if process is listening on port 5000
netstat -ano | findstr :5000
```

### View Backend Logs
The backend logs will show in the terminal where you ran `npm run dev`

Look for:
- ✅ `Server running on port 5000`
- ✅ `Database connected successfully`
- ❌ Any error messages

### Check Database Connection
```powershell
psql -h localhost -U postgres -d kpi_dashboard -c "SELECT COUNT(*) FROM users;"
```

---

## 🔄 Reset Everything (Nuclear Option)

If nothing works, start fresh:

```powershell
# 1. Stop all servers (Ctrl+C in terminals)

# 2. Remove node_modules
cd backend
Remove-Item -Recurse -Force node_modules
Remove-Item package-lock.json

# 3. Reinstall
npm install

# 4. Drop and recreate database
psql -U postgres -c "DROP DATABASE IF EXISTS kpi_dashboard;"
psql -U postgres -c "CREATE DATABASE kpi_dashboard;"

# 5. Run migrations
npm run migrate

# 6. Start server
npm run dev
```

---

## 📞 Still Having Issues?

### Check These Files Exist:
- ✅ `backend/package.json`
- ✅ `backend/.env` (not .env.example)
- ✅ `backend/src/index.ts`
- ✅ `backend/node_modules/` (after npm install)

### Verify Node.js Version:
```powershell
node --version  # Should be v18.x or higher
npm --version   # Should be v9.x or higher
```

### Check PostgreSQL:
```powershell
psql --version  # Should be 14.x or higher
```

### Review Documentation:
1. **QUICK_START_GUIDE.md** - Complete setup tutorial
2. **APPLICATION_URLS.md** - All URLs and endpoints
3. **COMPLETE_INSTALLATION_GUIDE.md** - Technical details

---

## ✅ Success Checklist

Before trying to access the application:

- [ ] Node.js 18+ installed
- [ ] PostgreSQL 14+ installed or Docker running
- [ ] Backend dependencies installed (`npm install`)
- [ ] `.env` file created and configured
- [ ] Database created and migrated
- [ ] Backend server running (`npm run dev`)
- [ ] Health check passes (`http://localhost:5000/health`)

Once all checked, you should be able to:
- ✅ Access backend at `http://localhost:5000`
- ✅ Login with `admin@example.com` / `Admin@123`
- ✅ Generate reports
- ✅ View dashboard

---

**Made with ❤️ by Bob**