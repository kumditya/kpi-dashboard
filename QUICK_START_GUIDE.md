# 🚀 Quick Start Guide - Login, Insert Data & Generate Reports

## Prerequisites
- Node.js 18+ installed
- PostgreSQL 14+ installed (or Docker)
- Git installed

---

## Step 1: Initial Setup (One-time)

### 1.1 Install Dependencies

```bash
# Backend dependencies
cd backend
npm install

# Frontend dependencies
cd ../frontend
npm install
```

### 1.2 Setup Environment Files

**Backend (.env):**
```bash
cd backend
cp .env.example .env
```

Edit `backend/.env`:
```env
NODE_ENV=development
PORT=5000

# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=kpi_dashboard
DB_USER=postgres
DB_PASSWORD=your_password

# JWT
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_REFRESH_SECRET=your-super-secret-refresh-key-change-this-in-production
JWT_EXPIRES_IN=1h
JWT_REFRESH_EXPIRES_IN=7d

# CORS
CORS_ORIGIN=http://localhost:3000
```

**Frontend (.env):**
```bash
cd ../frontend
cp .env.example .env
```

Edit `frontend/.env`:
```env
REACT_APP_API_URL=http://localhost:5000/api/v1
```

### 1.3 Setup Database

**Option A: Using Docker (Recommended)**
```bash
# Start PostgreSQL
docker-compose up -d postgres

# Wait 10 seconds for PostgreSQL to start
```

**Option B: Using Local PostgreSQL**
```bash
# Create database
psql -U postgres
CREATE DATABASE kpi_dashboard;
\q
```

### 1.4 Run Database Migrations

```bash
cd backend
npm run migrate
```

This creates all tables and inserts seed data including:
- Default admin user
- Sample departments
- Sample orders
- Sample KPIs

---

## Step 2: Start the Application

### 2.1 Start Backend (Terminal 1)

```bash
cd backend
npm run dev
```

You should see:
```
Server running on port 5000
Database connected successfully
```

### 2.2 Start Frontend (Terminal 2)

```bash
cd frontend
npm start
```

Browser will open automatically at `http://localhost:3000`

---

## Step 3: Login to the Application

### 3.1 Using the Web Interface

1. Open browser: `http://localhost:3000`
2. You'll see the login page
3. Enter credentials:
   - **Email:** `admin@example.com`
   - **Password:** `Admin@123`
4. Click "Sign In"
5. You'll be redirected to the Dashboard

### 3.2 Using API (Alternative)

```bash
curl -X POST http://localhost:5000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com",
    "password": "Admin@123"
  }'
```

Response:
```json
{
  "success": true,
  "data": {
    "user": {
      "user_id": "...",
      "username": "admin",
      "email": "admin@example.com",
      "role": "ADMIN"
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

**Save the accessToken** - you'll need it for API calls!

---

## Step 4: Insert Data

### 4.1 Create a Department (via API)

```bash
# Replace YOUR_ACCESS_TOKEN with the token from login
curl -X POST http://localhost:5000/api/v1/departments \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -d '{
    "department_name": "Sales",
    "description": "Sales Department",
    "target_orders_per_day": 100,
    "target_fallout_rate": 5.0
  }'
```

### 4.2 Create Orders (via API)

**Single Order:**
```bash
curl -X POST http://localhost:5000/api/v1/orders \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -d '{
    "order_number": "ORD-2024-001",
    "department_id": "DEPT_ID_FROM_STEP_4.1",
    "customer_name": "John Doe",
    "order_value": 1500.00,
    "status": "COMPLETED",
    "is_fallout": false,
    "fallout_reason": null,
    "order_date": "2024-01-15"
  }'
```

**Batch Orders (Multiple at once):**
```bash
curl -X POST http://localhost:5000/api/v1/orders/batch \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -d '{
    "orders": [
      {
        "order_number": "ORD-2024-002",
        "department_id": "DEPT_ID",
        "customer_name": "Jane Smith",
        "order_value": 2500.00,
        "status": "COMPLETED",
        "is_fallout": false,
        "order_date": "2024-01-15"
      },
      {
        "order_number": "ORD-2024-003",
        "department_id": "DEPT_ID",
        "customer_name": "Bob Johnson",
        "order_value": 1800.00,
        "status": "FALLOUT",
        "is_fallout": true,
        "fallout_reason": "Payment failed",
        "order_date": "2024-01-15"
      }
    ]
  }'
```

### 4.3 Using the Web Interface (Coming Soon)

The frontend pages for data entry are in development. For now, use the API endpoints above.

---

## Step 5: Generate Reports

### 5.1 Export Orders to CSV

```bash
curl -X GET "http://localhost:5000/api/v1/reports/orders/csv?start_date=2024-01-01&end_date=2024-12-31" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  --output orders_report.csv
```

**Parameters:**
- `start_date` (optional): Filter from date (YYYY-MM-DD)
- `end_date` (optional): Filter to date (YYYY-MM-DD)
- `department_id` (optional): Filter by department
- `status` (optional): Filter by status (PENDING, PROCESSING, COMPLETED, FALLOUT)

### 5.2 Export Orders to Excel

```bash
curl -X GET "http://localhost:5000/api/v1/reports/orders/excel?start_date=2024-01-01&end_date=2024-12-31" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  --output orders_report.xlsx
```

**Excel Features:**
- Multiple sheets (Orders, Summary)
- Conditional formatting (red for fallouts)
- Auto-sized columns
- Professional styling

### 5.3 Export KPI Summary to CSV

```bash
curl -X GET "http://localhost:5000/api/v1/reports/kpi/csv?start_date=2024-01-01&end_date=2024-12-31" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  --output kpi_summary.csv
```

### 5.4 Export Comprehensive Excel Report

```bash
curl -X GET "http://localhost:5000/api/v1/reports/comprehensive/excel?start_date=2024-01-01&end_date=2024-12-31" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  --output comprehensive_report.xlsx
```

**Includes:**
- Orders sheet with all order details
- KPI Summary sheet with daily metrics
- Department Performance sheet
- Executive Summary with key insights

### 5.5 Export KPI PDF Report

```bash
curl -X GET "http://localhost:5000/api/v1/reports/kpi/pdf?start_date=2024-01-01&end_date=2024-12-31" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  --output kpi_report.pdf
```

**PDF Features:**
- Executive summary
- Key metrics with visual indicators
- Department breakdown
- Trend analysis
- Professional formatting

### 5.6 Using Browser (Direct Download)

1. Login to the application
2. Open browser developer tools (F12)
3. Go to Console tab
4. Get your access token:
   ```javascript
   localStorage.getItem('accessToken')
   ```
5. Open new tab and visit:
   ```
   http://localhost:5000/api/v1/reports/orders/excel?start_date=2024-01-01&end_date=2024-12-31
   ```
6. Add the Authorization header using a browser extension like "ModHeader"
   - Or use the frontend export buttons (coming soon)

---

## Step 6: View Data in Dashboard

### 6.1 Dashboard Overview

1. Login to `http://localhost:3000`
2. Dashboard shows:
   - **Total Orders** - Count of all orders
   - **Completed Orders** - Successfully completed orders
   - **Fallout Rate** - Percentage of failed orders
   - **Average Order Value** - Mean order value
   - **Charts** - Visual representation of KPIs

### 6.2 View Orders

```bash
curl -X GET "http://localhost:5000/api/v1/orders?page=1&limit=50" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

### 6.3 View KPI Summary

```bash
curl -X GET "http://localhost:5000/api/v1/kpis/daily-summary?date=2024-01-15" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

### 6.4 View Department Statistics

```bash
curl -X GET "http://localhost:5000/api/v1/departments/DEPT_ID/statistics?start_date=2024-01-01&end_date=2024-12-31" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

---

## Complete Workflow Example

### Scenario: Sales Manager Daily Workflow

```bash
# 1. Login
TOKEN=$(curl -s -X POST http://localhost:5000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"Admin@123"}' \
  | jq -r '.data.accessToken')

# 2. Create today's orders
curl -X POST http://localhost:5000/api/v1/orders/batch \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "orders": [
      {
        "order_number": "ORD-'$(date +%Y%m%d)'-001",
        "department_id": "YOUR_DEPT_ID",
        "customer_name": "Customer A",
        "order_value": 1500.00,
        "status": "COMPLETED",
        "is_fallout": false,
        "order_date": "'$(date +%Y-%m-%d)'"
      },
      {
        "order_number": "ORD-'$(date +%Y%m%d)'-002",
        "department_id": "YOUR_DEPT_ID",
        "customer_name": "Customer B",
        "order_value": 2000.00,
        "status": "COMPLETED",
        "is_fallout": false,
        "order_date": "'$(date +%Y-%m-%d)'"
      }
    ]
  }'

# 3. View today's KPI summary
curl -X GET "http://localhost:5000/api/v1/kpis/daily-summary?date=$(date +%Y-%m-%d)" \
  -H "Authorization: Bearer $TOKEN"

# 4. Generate daily report
curl -X GET "http://localhost:5000/api/v1/reports/comprehensive/excel?start_date=$(date +%Y-%m-%d)&end_date=$(date +%Y-%m-%d)" \
  -H "Authorization: Bearer $TOKEN" \
  --output daily_report_$(date +%Y%m%d).xlsx

echo "Daily report saved: daily_report_$(date +%Y%m%d).xlsx"
```

---

## Troubleshooting

### Issue: "Cannot connect to database"
**Solution:**
```bash
# Check if PostgreSQL is running
docker ps  # If using Docker
# OR
sudo systemctl status postgresql  # If using local PostgreSQL

# Check connection
psql -U postgres -d kpi_dashboard -c "SELECT 1"
```

### Issue: "Invalid credentials"
**Solution:**
- Verify email: `admin@example.com`
- Verify password: `Admin@123`
- Check if seed data was loaded: `npm run migrate`

### Issue: "Token expired"
**Solution:**
```bash
# Get new token using refresh token
curl -X POST http://localhost:5000/api/v1/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{"refreshToken":"YOUR_REFRESH_TOKEN"}'
```

### Issue: "Report generation fails"
**Solution:**
- Ensure `reports` directory exists: `mkdir -p backend/reports`
- Check file permissions
- Verify date format: YYYY-MM-DD

---

## API Endpoints Summary

### Authentication
- `POST /api/v1/auth/login` - Login
- `POST /api/v1/auth/logout` - Logout
- `POST /api/v1/auth/refresh` - Refresh token

### Orders
- `POST /api/v1/orders` - Create order
- `POST /api/v1/orders/batch` - Create multiple orders
- `GET /api/v1/orders` - List orders
- `GET /api/v1/orders/:id` - Get order details
- `PUT /api/v1/orders/:id` - Update order
- `DELETE /api/v1/orders/:id` - Delete order

### Reports (Your Primary Feature!)
- `GET /api/v1/reports/orders/csv` - Export orders to CSV
- `GET /api/v1/reports/orders/excel` - Export orders to Excel
- `GET /api/v1/reports/kpi/csv` - Export KPI summary to CSV
- `GET /api/v1/reports/comprehensive/excel` - Comprehensive Excel report
- `GET /api/v1/reports/kpi/pdf` - KPI PDF report

### KPIs
- `GET /api/v1/kpis/daily-summary` - Daily KPI summary
- `GET /api/v1/kpis/trends` - KPI trends over time
- `GET /api/v1/kpis/department-fallouts` - Department fallout analysis

### Departments
- `POST /api/v1/departments` - Create department
- `GET /api/v1/departments` - List departments
- `GET /api/v1/departments/:id` - Get department details
- `GET /api/v1/departments/:id/statistics` - Department statistics

### Users
- `POST /api/v1/users` - Create user
- `GET /api/v1/users` - List users
- `PUT /api/v1/users/:id` - Update user
- `DELETE /api/v1/users/:id` - Delete user

### Alerts
- `POST /api/v1/alerts/rules` - Create alert rule
- `GET /api/v1/alerts/rules` - List alert rules
- `GET /api/v1/alerts/history` - Alert history
- `GET /api/v1/alerts/active` - Active alerts

---

## Next Steps

1. ✅ **You can now login, insert data, and generate reports!**
2. 📊 Explore the dashboard at `http://localhost:3000`
3. 📈 Generate reports using the API endpoints above
4. 🔔 Setup alert rules for automated monitoring
5. 👥 Create additional users with different roles

For detailed API documentation, see `COMPLETE_INSTALLATION_GUIDE.md`

---

**Made with ❤️ by Bob**