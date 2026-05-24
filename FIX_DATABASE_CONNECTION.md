# 🔧 Fix: "Failed to connect to database"

## Problem
Backend crashes with: `Failed to connect to database. Exiting...`

This means PostgreSQL is either:
1. Not running, OR
2. Wrong credentials in `.env` file

---

## ✅ Solution - Choose Your Setup Method

### Option A: Using Docker (Easiest - Recommended)

**Step 1: Start PostgreSQL with Docker**

```powershell
# From project root directory
docker-compose up -d postgres
```

**Step 2: Wait 10 seconds for PostgreSQL to start**

```powershell
timeout /t 10
```

**Step 3: Verify PostgreSQL is running**

```powershell
docker ps
```

You should see a container named `postgres` with status "Up"

**Step 4: Check backend .env file**

Open `backend/.env` and verify these settings:

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=kpi_dashboard
DB_USER=postgres
DB_PASSWORD=postgres
```

**Step 5: Create database and tables**

```powershell
cd backend
npm run migrate
```

**Step 6: Restart backend**

```powershell
npm run dev
```

Should now show: `✅ Database connected successfully`

---

### Option B: Using Local PostgreSQL

**Step 1: Check if PostgreSQL is running**

```powershell
# Check service status
Get-Service postgresql*
```

**Step 2: Start PostgreSQL if not running**

```powershell
# Start the service (adjust version number if needed)
Start-Service postgresql-x64-14
```

**Step 3: Test connection**

```powershell
psql -U postgres -c "SELECT version();"
```

If this asks for password, note it down.

**Step 4: Update backend .env file**

Open `backend/.env` and set your PostgreSQL password:

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=kpi_dashboard
DB_USER=postgres
DB_PASSWORD=your_actual_postgres_password
```

**Step 5: Create database**

```powershell
psql -U postgres -c "CREATE DATABASE kpi_dashboard;"
```

**Step 6: Create tables**

```powershell
cd backend
npm run migrate
```

**Step 7: Restart backend**

```powershell
npm run dev
```

Should now show: `✅ Database connected successfully`

---

## 🔍 Detailed Troubleshooting

### Issue 1: Docker not installed

**Check if Docker is installed:**
```powershell
docker --version
```

**If not installed:**
1. Download Docker Desktop from: https://www.docker.com/products/docker-desktop
2. Install and restart computer
3. Start Docker Desktop
4. Try Option A again

### Issue 2: PostgreSQL not installed (for Option B)

**Check if PostgreSQL is installed:**
```powershell
psql --version
```

**If not installed:**
1. Download from: https://www.postgresql.org/download/windows/
2. Install PostgreSQL 14 or higher
3. Remember the password you set during installation
4. Try Option B again

### Issue 3: Wrong database credentials

**Test your credentials:**
```powershell
psql -h localhost -U postgres -d postgres
```

If this works, you have the right credentials. Update `backend/.env` with these.

### Issue 4: Database doesn't exist

**Create the database:**
```powershell
psql -U postgres -c "CREATE DATABASE kpi_dashboard;"
```

Then run migrations:
```powershell
cd backend
npm run migrate
```

### Issue 5: Port 5432 already in use

**Check what's using port 5432:**
```powershell
netstat -ano | findstr :5432
```

**Kill the process or change port in .env:**
```env
DB_PORT=5433
```

---

## 🎯 Quick Fix Commands

**For Docker users (copy-paste all):**

```powershell
# Start PostgreSQL
docker-compose up -d postgres

# Wait
timeout /t 10

# Create tables
cd backend
npm run migrate

# Start backend
npm run dev
```

**For Local PostgreSQL users:**

```powershell
# Start PostgreSQL
Start-Service postgresql-x64-14

# Create database
psql -U postgres -c "CREATE DATABASE kpi_dashboard;"

# Create tables
cd backend
npm run migrate

# Start backend
npm run dev
```

---

## ✅ Success Indicators

When database connection works, you'll see:

```
[INFO] Connecting to database...
[INFO] Database connected successfully
[INFO] Server running on port 5000
```

**No crash, no errors!** ✅

---

## 🔄 After Fixing Database

Once backend starts successfully:

1. **Test health endpoint:**
   ```powershell
   curl http://localhost:5000/health
   ```
   Should return: `{"status":"ok"}`

2. **Try login again:**
   - Go to `http://localhost:3001/login`
   - Email: `admin@example.com`
   - Password: `Admin@123`

3. **Should work now!** 🎉

---

## 📋 Checklist

Before starting backend, ensure:

- [ ] PostgreSQL is running (Docker or local)
- [ ] Database `kpi_dashboard` exists
- [ ] Tables are created (`npm run migrate`)
- [ ] `.env` file has correct credentials
- [ ] Port 5432 is available

Then:
- [ ] Start backend: `npm run dev`
- [ ] See "Database connected successfully"
- [ ] Test: `curl http://localhost:5000/health`
- [ ] Login at `http://localhost:3001/login`

---

## 💡 Recommended Setup

**I recommend using Docker** because:
- ✅ No need to install PostgreSQL separately
- ✅ Consistent configuration
- ✅ Easy to start/stop
- ✅ No password issues
- ✅ Works the same on all computers

Just run:
```powershell
docker-compose up -d postgres
```

---

**Made with ❤️ by Bob**