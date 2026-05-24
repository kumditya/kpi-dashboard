# 🧪 End-to-End Testing Steps - Complete Application Test

## 📋 Quick Summary

**Time Required:** 15-20 minutes  
**Prerequisites:** Node.js 18+, PostgreSQL or Docker  
**Goal:** Test complete application from setup to report generation

---

## 🚀 PART 1: SETUP (5 minutes)

### Step 1: Enable PowerShell Scripts (One-time)
```powershell
# Run as Administrator
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```
**Expected:** Type `Y` and press Enter

---

### Step 2: Install Backend Dependencies
```powershell
cd backend
npm install
```
**Expected:** `added 200+ packages in 30-60s`

---

### Step 3: Setup Environment File
```powershell
copy .env.example .env
```
**Then edit `backend/.env`:**
- Set `DB_PASSWORD=postgres` (or your PostgreSQL password)

---

### Step 4: Start PostgreSQL Database
```powershell
# Using Docker (recommended)
cd ..
docker-compose up -d postgres

# Wait 10 seconds
timeout /t 10
```
**Expected:** `Container postgres started`

---

### Step 5: Create Database Tables
```powershell
cd backend
npm run migrate
```
**Expected:**
```
✓ Database tables created
✓ Seed data inserted
✓ Admin user created: admin@example.com
```

---

### Step 6: Start Backend Server
```powershell
npm run dev
```
**Expected:**
```
[INFO] Database connected successfully
[INFO] Server running on port 5000
```
**✅ Keep this terminal open!**

---

## 🧪 PART 2: BACKEND TESTING (5 minutes)

### Test 1: Health Check
**Open new terminal:**
```powershell
curl http://localhost:5000/health
```
**Expected:**
```json
{"status":"ok","timestamp":"..."}
```
✅ **Pass:** Backend is running

---

### Test 2: Login API
```powershell
curl -X POST http://localhost:5000/api/v1/auth/login `
  -H "Content-Type: application/json" `
  -d '{\"email\":\"admin@example.com\",\"password\":\"Admin@123\"}'
```
**Expected:**
```json
{
  "success": true,
  "data": {
    "user": {...},
    "accessToken": "eyJhbGc...",
    "refreshToken": "eyJhbGc..."
  }
}
```
✅ **Pass:** Authentication working

**📝 Save the accessToken for next tests!**

---

### Test 3: Get Orders
```powershell
# Replace YOUR_TOKEN with the accessToken from Test 2
curl http://localhost:5000/api/v1/orders `
  -H "Authorization: Bearer YOUR_TOKEN"
```
**Expected:**
```json
{
  "success": true,
  "data": [...],
  "pagination": {...}
}
```
✅ **Pass:** Orders API working

---

### Test 4: Get KPI Summary
```powershell
curl "http://localhost:5000/api/v1/kpis/daily-summary?date=2024-01-15" `
  -H "Authorization: Bearer YOUR_TOKEN"
```
**Expected:**
```json
{
  "success": true,
  "data": {
    "total_orders": 50,
    "completed_orders": 45,
    "fallout_rate": 10.0,
    ...
  }
}
```
✅ **Pass:** KPI API working

---

### Test 5: Generate CSV Report
```powershell
curl -X GET "http://localhost:5000/api/v1/reports/orders/csv" `
  -H "Authorization: Bearer YOUR_TOKEN" `
  --output orders.csv
```
**Expected:** File `orders.csv` downloaded
✅ **Pass:** CSV report generation working

---

### Test 6: Generate Excel Report
```powershell
curl -X GET "http://localhost:5000/api/v1/reports/comprehensive/excel" `
  -H "Authorization: Bearer YOUR_TOKEN" `
  --output report.xlsx
```
**Expected:** File `report.xlsx` downloaded
✅ **Pass:** Excel report generation working

---

### Test 7: Generate PDF Report
```powershell
curl -X GET "http://localhost:5000/api/v1/reports/kpi/pdf" `
  -H "Authorization: Bearer YOUR_TOKEN" `
  --output kpi_report.pdf
```
**Expected:** File `kpi_report.pdf` downloaded
✅ **Pass:** PDF report generation working

---

## 🎨 PART 3: FRONTEND TESTING (5 minutes)

### Step 7: Start Frontend
**Open new terminal:**
```powershell
cd frontend
npm start
```
**Expected:**
- Browser opens automatically at `http://localhost:3001`
- Login page appears

**✅ Keep this terminal open!**

---

### Test 8: Login via UI
1. **Go to:** `http://localhost:3001/login`
2. **Enter:**
   - Email: `admin@example.com`
   - Password: `Admin@123`
3. **Click:** "Sign In"

**Expected:**
- Redirected to dashboard
- URL changes to `http://localhost:3001/`
- Dashboard shows KPI cards

✅ **Pass:** Frontend login working

---

### Test 9: Dashboard Display
**Check dashboard shows:**
- ✅ Total Orders card
- ✅ Completed Orders card
- ✅ Fallout Rate card
- ✅ Average Order Value card
- ✅ Charts/graphs
- ✅ Navigation menu (Dashboard, Departments, Alerts, Users)
- ✅ User profile in header
- ✅ Logout button

✅ **Pass:** Dashboard rendering correctly

---

### Test 10: Navigation
**Click each menu item:**

1. **Click "Departments"**
   - URL: `http://localhost:3001/departments`
   - Shows department list
   - ✅ Pass

2. **Click "Alerts"**
   - URL: `http://localhost:3001/alerts`
   - Shows alert rules and history
   - ✅ Pass

3. **Click "Users"** (Admin only)
   - URL: `http://localhost:3001/users`
   - Shows user list
   - ✅ Pass

4. **Click "Dashboard"**
   - Returns to dashboard
   - ✅ Pass

✅ **Pass:** Navigation working

---

### Test 11: Browser Console Check
**Press F12 to open Developer Tools:**

1. **Go to Console tab**
   - Should see no red errors
   - May see info/debug messages (OK)
   - ✅ Pass: No errors

2. **Go to Network tab**
   - Click "Dashboard"
   - Should see API calls to `http://localhost:5000/api/v1/...`
   - All should return status 200
   - ✅ Pass: API calls successful

---

### Test 12: Logout
1. **Click "Logout" button** in header
2. **Expected:**
   - Redirected to login page
   - URL: `http://localhost:3001/login`
   - Cannot access dashboard without login

✅ **Pass:** Logout working

---

## 📊 PART 4: DATA FLOW TESTING (5 minutes)

### Test 13: Create Order via API
```powershell
curl -X POST http://localhost:5000/api/v1/orders `
  -H "Content-Type: application/json" `
  -H "Authorization: Bearer YOUR_TOKEN" `
  -d '{
    \"order_number\": \"TEST-001\",
    \"department_id\": \"DEPT_ID_FROM_SEED_DATA\",
    \"customer_name\": \"Test Customer\",
    \"order_value\": 1500.00,
    \"status\": \"COMPLETED\",
    \"is_fallout\": false,
    \"order_date\": \"2024-01-20\"
  }'
```
**Expected:**
```json
{
  "success": true,
  "data": {
    "order_id": "...",
    "order_number": "TEST-001",
    ...
  }
}
```
✅ **Pass:** Order creation working

---

### Test 14: Verify Order in Dashboard
1. **Refresh dashboard** in browser
2. **Check:**
   - Total Orders count increased
   - New order appears in list (if visible)

✅ **Pass:** Data flow from API to UI working

---

### Test 15: Create Department
```powershell
curl -X POST http://localhost:5000/api/v1/departments `
  -H "Content-Type: application/json" `
  -H "Authorization: Bearer YOUR_TOKEN" `
  -d '{
    \"department_name\": \"Test Department\",
    \"description\": \"Testing department creation\",
    \"target_orders_per_day\": 100,
    \"target_fallout_rate\": 5.0
  }'
```
**Expected:**
```json
{
  "success": true,
  "data": {
    "department_id": "...",
    "department_name": "Test Department",
    ...
  }
}
```
✅ **Pass:** Department creation working

---

### Test 16: Verify Department in UI
1. **Click "Departments"** in navigation
2. **Check:**
   - "Test Department" appears in list

✅ **Pass:** Department CRUD working

---

### Test 17: Create Alert Rule
```powershell
curl -X POST http://localhost:5000/api/v1/alerts/rules `
  -H "Content-Type: application/json" `
  -H "Authorization: Bearer YOUR_TOKEN" `
  -d '{
    \"rule_name\": \"Test Alert\",
    \"description\": \"Testing alert creation\",
    \"metric_type\": \"fallout_rate\",
    \"threshold_value\": 10.0,
    \"comparison_operator\": \">\",
    \"notification_channels\": [\"EMAIL\"],
    \"recipient_emails\": [\"admin@example.com\"],
    \"is_enabled\": true,
    \"check_frequency_minutes\": 60
  }'
```
**Expected:**
```json
{
  "success": true,
  "data": {
    "alert_rule_id": "...",
    "rule_name": "Test Alert",
    ...
  }
}
```
✅ **Pass:** Alert creation working

---

### Test 18: Verify Alert in UI
1. **Click "Alerts"** in navigation
2. **Check:**
   - "Test Alert" appears in rules list

✅ **Pass:** Alert system working

---

## 📈 PART 5: REPORT GENERATION TESTING (5 minutes)

### Test 19: Generate All Report Types

**CSV Report:**
```powershell
curl -X GET "http://localhost:5000/api/v1/reports/orders/csv?start_date=2024-01-01&end_date=2024-12-31" `
  -H "Authorization: Bearer YOUR_TOKEN" `
  --output test_orders.csv
```
**Verify:** Open `test_orders.csv` - should contain order data
✅ **Pass:** CSV generation working

---

**Excel Report:**
```powershell
curl -X GET "http://localhost:5000/api/v1/reports/orders/excel?start_date=2024-01-01&end_date=2024-12-31" `
  -H "Authorization: Bearer YOUR_TOKEN" `
  --output test_orders.xlsx
```
**Verify:** Open `test_orders.xlsx` - should have formatted data
✅ **Pass:** Excel generation working

---

**Comprehensive Excel:**
```powershell
curl -X GET "http://localhost:5000/api/v1/reports/comprehensive/excel?start_date=2024-01-01&end_date=2024-12-31" `
  -H "Authorization: Bearer YOUR_TOKEN" `
  --output test_comprehensive.xlsx
```
**Verify:** Open `test_comprehensive.xlsx` - should have multiple sheets
✅ **Pass:** Multi-sheet Excel working

---

**KPI CSV:**
```powershell
curl -X GET "http://localhost:5000/api/v1/reports/kpi/csv?start_date=2024-01-01&end_date=2024-12-31" `
  -H "Authorization: Bearer YOUR_TOKEN" `
  --output test_kpi.csv
```
**Verify:** Open `test_kpi.csv` - should contain KPI metrics
✅ **Pass:** KPI CSV working

---

**PDF Report:**
```powershell
curl -X GET "http://localhost:5000/api/v1/reports/kpi/pdf?start_date=2024-01-01&end_date=2024-12-31" `
  -H "Authorization: Bearer YOUR_TOKEN" `
  --output test_kpi.pdf
```
**Verify:** Open `test_kpi.pdf` - should be formatted PDF
✅ **Pass:** PDF generation working

---

## ✅ FINAL VERIFICATION CHECKLIST

### Backend Tests (7/7)
- [ ] Health check returns OK
- [ ] Login API returns token
- [ ] Orders API returns data
- [ ] KPI API returns metrics
- [ ] CSV report downloads
- [ ] Excel report downloads
- [ ] PDF report downloads

### Frontend Tests (6/6)
- [ ] Login page loads
- [ ] Login redirects to dashboard
- [ ] Dashboard shows KPI cards
- [ ] Navigation works (all pages)
- [ ] No console errors
- [ ] Logout works

### Data Flow Tests (6/6)
- [ ] Create order via API
- [ ] Order appears in dashboard
- [ ] Create department via API
- [ ] Department appears in UI
- [ ] Create alert via API
- [ ] Alert appears in UI

### Report Tests (5/5)
- [ ] CSV report generates
- [ ] Excel report generates
- [ ] Comprehensive Excel generates
- [ ] KPI CSV generates
- [ ] PDF report generates

---

## 🎯 SUCCESS CRITERIA

**All tests pass if:**
- ✅ Backend starts without errors
- ✅ Frontend loads and displays correctly
- ✅ Login works (API and UI)
- ✅ All API endpoints return data
- ✅ All pages navigate correctly
- ✅ Data created via API appears in UI
- ✅ All 5 report types generate successfully
- ✅ No errors in browser console
- ✅ No errors in backend terminal

**Total Tests:** 19  
**Expected Pass Rate:** 100%

---

## 📊 TEST RESULTS TEMPLATE

```
=== END-TO-END TEST RESULTS ===

SETUP:
[✓] PowerShell scripts enabled
[✓] Backend dependencies installed
[✓] Environment configured
[✓] PostgreSQL running
[✓] Database migrated
[✓] Backend started
[✓] Frontend started

BACKEND TESTS:
[✓] Test 1: Health check
[✓] Test 2: Login API
[✓] Test 3: Get orders
[✓] Test 4: Get KPI summary
[✓] Test 5: CSV report
[✓] Test 6: Excel report
[✓] Test 7: PDF report

FRONTEND TESTS:
[✓] Test 8: Login UI
[✓] Test 9: Dashboard display
[✓] Test 10: Navigation
[✓] Test 11: Console check
[✓] Test 12: Logout

DATA FLOW TESTS:
[✓] Test 13: Create order
[✓] Test 14: Verify in dashboard
[✓] Test 15: Create department
[✓] Test 16: Verify in UI
[✓] Test 17: Create alert
[✓] Test 18: Verify in UI

REPORT TESTS:
[✓] Test 19a: CSV report
[✓] Test 19b: Excel report
[✓] Test 19c: Comprehensive Excel
[✓] Test 19d: KPI CSV
[✓] Test 19e: PDF report

TOTAL: 19/19 PASSED (100%)
STATUS: ✅ ALL TESTS PASSED
```

---

## 🚨 Troubleshooting

**If any test fails, check:**

1. **Backend not starting:**
   - Read `FIX_DATABASE_CONNECTION.md`
   - Ensure PostgreSQL is running
   - Check `.env` file configuration

2. **Frontend not loading:**
   - Check backend is running on port 5000
   - Check frontend API URL in `src/config/api.ts`
   - Clear browser cache

3. **Login fails:**
   - Verify database was migrated (`npm run migrate`)
   - Check admin user exists in database
   - Check backend logs for errors

4. **Reports fail:**
   - Check `backend/reports/` directory exists
   - Check file permissions
   - Verify token is valid

5. **API returns errors:**
   - Check backend terminal for error logs
   - Verify token in Authorization header
   - Check request body format

---

## 📝 Notes

- **Time:** Complete test takes 15-20 minutes
- **Prerequisites:** All setup steps must be completed first
- **Token:** Save the access token from login for all API tests
- **Files:** Report files will be saved in current directory
- **Logs:** Check backend terminal for detailed error messages

---

## 🎉 Completion

**When all 19 tests pass:**
- ✅ Application is fully functional
- ✅ All features working end-to-end
- ✅ Ready for production use
- ✅ Report generation confirmed working

**Congratulations! Your KPI Dashboard is 100% operational!** 🚀

---

**Made with ❤️ by Bob**