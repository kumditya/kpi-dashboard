# 🌐 KPI Dashboard Application - Complete URL Reference

## 🏠 Main Application URLs

### Frontend Application
```
http://localhost:3000
```
- **Login Page:** `http://localhost:3000/login`
- **Dashboard:** `http://localhost:3000/` (requires login)
- **Departments:** `http://localhost:3000/departments` (requires login)
- **Alerts:** `http://localhost:3000/alerts` (requires login)
- **Users:** `http://localhost:3000/users` (requires login, Admin only)

### Backend API
```
http://localhost:5000
```
- **Base API URL:** `http://localhost:5000/api/v1`
- **Health Check:** `http://localhost:5000/health`
- **API Health:** `http://localhost:5000/api/v1/health`

---

## 🔐 Authentication Endpoints

### Login
```
POST http://localhost:5000/api/v1/auth/login
```
**Body:**
```json
{
  "email": "admin@example.com",
  "password": "Admin@123"
}
```

### Logout
```
POST http://localhost:5000/api/v1/auth/logout
```

### Refresh Token
```
POST http://localhost:5000/api/v1/auth/refresh
```

### Change Password
```
POST http://localhost:5000/api/v1/auth/change-password
```

---

## 📦 Order Management Endpoints

### Create Order
```
POST http://localhost:5000/api/v1/orders
```

### Create Multiple Orders (Batch)
```
POST http://localhost:5000/api/v1/orders/batch
```

### Get All Orders
```
GET http://localhost:5000/api/v1/orders?page=1&limit=50
```

### Get Order by ID
```
GET http://localhost:5000/api/v1/orders/{order_id}
```

### Update Order
```
PUT http://localhost:5000/api/v1/orders/{order_id}
```

### Delete Order
```
DELETE http://localhost:5000/api/v1/orders/{order_id}
```

### Filter Orders
```
GET http://localhost:5000/api/v1/orders?status=COMPLETED&department_id={dept_id}&start_date=2024-01-01&end_date=2024-12-31
```

---

## 📊 Report Generation Endpoints (Primary Feature!)

### Export Orders to CSV
```
GET http://localhost:5000/api/v1/reports/orders/csv?start_date=2024-01-01&end_date=2024-12-31
```
**Query Parameters:**
- `start_date` (optional): YYYY-MM-DD
- `end_date` (optional): YYYY-MM-DD
- `department_id` (optional): Filter by department
- `status` (optional): PENDING, PROCESSING, COMPLETED, FALLOUT

### Export Orders to Excel
```
GET http://localhost:5000/api/v1/reports/orders/excel?start_date=2024-01-01&end_date=2024-12-31
```
**Features:**
- Multiple sheets (Orders, Summary)
- Conditional formatting
- Professional styling

### Export KPI Summary to CSV
```
GET http://localhost:5000/api/v1/reports/kpi/csv?start_date=2024-01-01&end_date=2024-12-31
```

### Export Comprehensive Excel Report
```
GET http://localhost:5000/api/v1/reports/comprehensive/excel?start_date=2024-01-01&end_date=2024-12-31
```
**Includes:**
- Orders sheet
- KPI Summary sheet
- Department Performance sheet
- Executive Summary

### Export KPI PDF Report
```
GET http://localhost:5000/api/v1/reports/kpi/pdf?start_date=2024-01-01&end_date=2024-12-31
```
**Features:**
- Executive summary
- Key metrics with visual indicators
- Department breakdown
- Trend analysis

### Cleanup Old Reports
```
POST http://localhost:5000/api/v1/reports/cleanup?days=7
```

---

## 📈 KPI Analytics Endpoints

### Get Daily KPI Summary
```
GET http://localhost:5000/api/v1/kpis/daily-summary?date=2024-01-15
```

### Get KPI Trends
```
GET http://localhost:5000/api/v1/kpis/trends?start_date=2024-01-01&end_date=2024-01-31&department_id={dept_id}
```

### Get Department Fallout Analysis
```
GET http://localhost:5000/api/v1/kpis/department-fallouts?start_date=2024-01-01&end_date=2024-01-31
```

---

## 🏢 Department Management Endpoints

### Create Department
```
POST http://localhost:5000/api/v1/departments
```

### Get All Departments
```
GET http://localhost:5000/api/v1/departments?page=1&limit=50
```

### Get Department by ID
```
GET http://localhost:5000/api/v1/departments/{department_id}
```

### Update Department
```
PUT http://localhost:5000/api/v1/departments/{department_id}
```

### Delete Department
```
DELETE http://localhost:5000/api/v1/departments/{department_id}
```

### Get Department Statistics
```
GET http://localhost:5000/api/v1/departments/{department_id}/statistics?start_date=2024-01-01&end_date=2024-12-31
```

---

## 👥 User Management Endpoints

### Create User
```
POST http://localhost:5000/api/v1/users
```

### Get All Users
```
GET http://localhost:5000/api/v1/users?page=1&limit=50
```

### Get User by ID
```
GET http://localhost:5000/api/v1/users/{user_id}
```

### Update User
```
PUT http://localhost:5000/api/v1/users/{user_id}
```

### Delete User
```
DELETE http://localhost:5000/api/v1/users/{user_id}
```

### Update User Role
```
PUT http://localhost:5000/api/v1/users/{user_id}/role
```

### Reset User Password
```
POST http://localhost:5000/api/v1/users/{user_id}/reset-password
```

### Lock/Unlock User Account
```
POST http://localhost:5000/api/v1/users/{user_id}/lock
POST http://localhost:5000/api/v1/users/{user_id}/unlock
```

---

## 🔔 Alert Management Endpoints

### Create Alert Rule
```
POST http://localhost:5000/api/v1/alerts/rules
```

### Get All Alert Rules
```
GET http://localhost:5000/api/v1/alerts/rules?page=1&limit=50
```

### Get Alert Rule by ID
```
GET http://localhost:5000/api/v1/alerts/rules/{rule_id}
```

### Update Alert Rule
```
PUT http://localhost:5000/api/v1/alerts/rules/{rule_id}
```

### Delete Alert Rule
```
DELETE http://localhost:5000/api/v1/alerts/rules/{rule_id}
```

### Get Alert History
```
GET http://localhost:5000/api/v1/alerts/history?page=1&limit=50&status=TRIGGERED
```

### Get Active Alerts
```
GET http://localhost:5000/api/v1/alerts/active
```

### Resolve Alert
```
POST http://localhost:5000/api/v1/alerts/history/{alert_id}/resolve
```

### Snooze Alert
```
POST http://localhost:5000/api/v1/alerts/history/{alert_id}/snooze
```
**Body:**
```json
{
  "minutes": 60
}
```

---

## 🏥 Health Check Endpoints

### Backend Health
```
GET http://localhost:5000/health
```

### API Health
```
GET http://localhost:5000/api/v1/health
```

### Database Health
```
GET http://localhost:5000/api/v1/health/db
```

---

## 🔗 Quick Access URLs

### For Testing in Browser

**After Login, you can directly access:**

1. **Dashboard:**
   ```
   http://localhost:3000/
   ```

2. **View Departments:**
   ```
   http://localhost:3000/departments
   ```

3. **View Alerts:**
   ```
   http://localhost:3000/alerts
   ```

4. **Manage Users (Admin only):**
   ```
   http://localhost:3000/users
   ```

### For API Testing (Postman/Insomnia)

**Import this base URL:**
```
http://localhost:5000/api/v1
```

**Common Headers:**
```
Content-Type: application/json
Authorization: Bearer {your_access_token}
```

---

## 📥 Direct Download URLs (After Login)

### Download Today's Report
```
http://localhost:5000/api/v1/reports/comprehensive/excel?start_date=2024-01-23&end_date=2024-01-23
```

### Download Monthly Report
```
http://localhost:5000/api/v1/reports/comprehensive/excel?start_date=2024-01-01&end_date=2024-01-31
```

### Download Orders CSV
```
http://localhost:5000/api/v1/reports/orders/csv?start_date=2024-01-01&end_date=2024-12-31
```

### Download KPI PDF
```
http://localhost:5000/api/v1/reports/kpi/pdf?start_date=2024-01-01&end_date=2024-12-31
```

**Note:** Add Authorization header with Bearer token for direct downloads

---

## 🌍 Production URLs (When Deployed)

### Frontend
```
https://your-domain.com
```

### Backend API
```
https://api.your-domain.com/api/v1
```

### Update Environment Variables:
**Frontend (.env):**
```env
REACT_APP_API_URL=https://api.your-domain.com/api/v1
```

**Backend (.env):**
```env
CORS_ORIGIN=https://your-domain.com
```

---

## 🧪 Testing URLs with cURL

### Quick Test - Health Check
```bash
curl http://localhost:5000/health
```

### Quick Test - Login
```bash
curl -X POST http://localhost:5000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"Admin@123"}'
```

### Quick Test - Get Orders (with token)
```bash
curl http://localhost:5000/api/v1/orders \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### Quick Test - Download Report
```bash
curl -X GET "http://localhost:5000/api/v1/reports/orders/excel" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  --output report.xlsx
```

---

## 📱 Mobile/Tablet Access

The frontend is responsive and works on mobile devices:

```
http://YOUR_LOCAL_IP:3000
```

**Example:**
```
http://192.168.1.100:3000
```

**To find your local IP:**
- Windows: `ipconfig`
- Mac/Linux: `ifconfig` or `ip addr`

---

## 🔒 Default Credentials

**Admin Account:**
- Email: `admin@example.com`
- Password: `Admin@123`

**Manager Account (if seeded):**
- Email: `manager@example.com`
- Password: `Manager@123`

---

## 📚 Documentation URLs

All documentation is in your project root:

1. **QUICK_START_GUIDE.md** - Step-by-step tutorial
2. **APPLICATION_URLS.md** - This file (complete URL reference)
3. **COMPLETE_INSTALLATION_GUIDE.md** - Technical setup guide
4. **PROJECT_STATUS.md** - Project overview and status

---

## 🎯 Most Important URLs

### For Daily Use:
1. **Login:** `http://localhost:3000/login`
2. **Dashboard:** `http://localhost:3000/`
3. **Generate Report:** `http://localhost:5000/api/v1/reports/comprehensive/excel`

### For Development:
1. **Backend Health:** `http://localhost:5000/health`
2. **API Docs:** See QUICK_START_GUIDE.md
3. **Database:** `postgresql://localhost:5432/kpi_dashboard`

---

**Made with ❤️ by Bob**