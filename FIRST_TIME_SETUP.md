# 🚀 First Time Setup - Step by Step to Login

Follow these steps **in order** to get your application running and login successfully.

---

## ✅ Step 1: Enable PowerShell Scripts (One-time only)

**Open PowerShell as Administrator:**
1. Press `Win + X` on keyboard
2. Click "Windows PowerShell (Admin)" or "Terminal (Admin)"
3. Copy and paste this command:

```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

4. Type `Y` and press Enter
5. Close the admin PowerShell window

**Why?** This allows npm commands to run on Windows.

---

## ✅ Step 2: Install Backend Dependencies

**Open a new terminal in VS Code:**
1. Press `Ctrl + `` (backtick) to open terminal
2. Run these commands:

```powershell
cd backend
npm install
```

**Wait 1-2 minutes.** You'll see:
```
added 200+ packages
```

**Why?** This installs all the libraries the backend needs (Express, PostgreSQL, JWT, etc.)

---

## ✅ Step 3: Setup Environment File

**Still in the backend directory, run:**

```powershell
copy .env.example .env
```

**Then edit the `.env` file:**
1. Open `backend/.env` in VS Code
2. Find this line:
   ```
   DB_PASSWORD=postgres
   ```
3. Change `postgres` to your actual PostgreSQL password
4. Save the file (Ctrl+S)

**Why?** The backend needs to know how to connect to your database.

---

## ✅ Step 4: Setup PostgreSQL Database

**Choose ONE option:**

### Option A: Using Docker (Easiest - Recommended)

```powershell
# Go back to project root
cd ..

# Start PostgreSQL
docker-compose up -d postgres

# Wait 10 seconds
timeout /t 10

# Create database tables
cd backend
npm run migrate
```

### Option B: Using Local PostgreSQL

```powershell
# Create database
psql -U postgres -c "CREATE DATABASE kpi_dashboard;"

# Create tables
cd backend
npm run migrate
```

**You should see:**
```
✓ Database tables created
✓ Seed data inserted
✓ Admin user created
```

**Why?** This creates the database structure and adds a default admin user.

---

## ✅ Step 5: Start Backend Server

**In the backend directory, run:**

```powershell
npm run dev
```

**You should see:**
```
[INFO] Server running on port 5000
[INFO] Database connected successfully
```

**✅ KEEP THIS TERMINAL OPEN!** The backend must stay running.

**Why?** This starts the API server that handles login, data, and reports.

---

## ✅ Step 6: Test Backend is Working

**Open a NEW terminal** (don't close the backend one!) and run:

```powershell
curl http://localhost:5000/health
```

**You should see:**
```json
{"status":"ok","timestamp":"..."}
```

**If you see this, backend is working! ✅**

**Why?** This confirms the backend server is running and responding.

---

## ✅ Step 7: Restart Frontend

**The frontend is already running on port 3001, but we need to restart it:**

1. Find the terminal where frontend is running
2. Press `Ctrl + C` to stop it
3. Run:

```powershell
cd frontend
npm start
```

**Browser will open automatically at `http://localhost:3001`**

**Why?** Frontend needs to reload to use the corrected backend URL (port 5000).

---

## ✅ Step 8: Login!

**Now you can login:**

1. Browser should show login page at `http://localhost:3001/login`
2. Enter these credentials:
   - **Email:** `admin@example.com`
   - **Password:** `Admin@123`
3. Click "Sign In"

**You should be redirected to the dashboard! 🎉**

---

## 🔍 Troubleshooting

### Problem: "npm: command not found"

**Solution:** Install Node.js
1. Go to https://nodejs.org/
2. Download and install LTS version (18.x or higher)
3. Restart VS Code
4. Try again

### Problem: "Cannot connect to database"

**Solution:** PostgreSQL not running

**If using Docker:**
```powershell
docker-compose up -d postgres
```

**If using local PostgreSQL:**
```powershell
# Windows
Start-Service postgresql-x64-14
```

### Problem: "Port 5000 already in use"

**Solution:** Kill the process using port 5000

```powershell
# Find process
netstat -ano | findstr :5000

# Kill it (replace 1234 with actual PID)
taskkill /PID 1234 /F
```

### Problem: Login still fails

**Check these:**

1. **Backend running?**
   ```powershell
   curl http://localhost:5000/health
   ```
   Should return `{"status":"ok"}`

2. **Database setup?**
   ```powershell
   cd backend
   npm run migrate
   ```

3. **Check browser console:**
   - Press F12 in browser
   - Go to Console tab
   - Look for error messages

---

## 📋 Quick Checklist

Before trying to login, make sure:

- [ ] PowerShell execution policy enabled
- [ ] Backend dependencies installed (`npm install`)
- [ ] `.env` file created and configured
- [ ] PostgreSQL running (Docker or local)
- [ ] Database migrated (`npm run migrate`)
- [ ] Backend server running (`npm run dev`)
- [ ] Backend health check passes
- [ ] Frontend restarted

---

## 🎯 Summary

**Two terminals must be running:**

**Terminal 1 - Backend:**
```powershell
cd backend
npm run dev
```
Shows: `Server running on port 5000`

**Terminal 2 - Frontend:**
```powershell
cd frontend
npm start
```
Opens: `http://localhost:3001`

**Then login with:**
- Email: `admin@example.com`
- Password: `Admin@123`

---

## 📞 Need More Help?

Check these guides:
1. **TROUBLESHOOTING.md** - Detailed troubleshooting
2. **QUICK_START_GUIDE.md** - Complete tutorial
3. **APPLICATION_URLS.md** - All URLs and endpoints

---

**Made with ❤️ by Bob**