# KPI Reporting Dashboard

A real-time KPI reporting dashboard for monitoring order processing workflows across multiple departments.

## 📊 Project Overview

This application provides visibility into key performance indicators (KPIs) for order processing operations:

- **Daily Order Processing Metrics**: Track successful orders vs fallouts
- **Department-wise Analytics**: Monitor performance by department
- **Real-time Updates**: Auto-refreshing dashboard with latest data
- **Alert System**: Configurable alerts for threshold breaches
- **Historical Trends**: Analyze patterns over time

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        Frontend (React)                      │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │  Dashboard   │  │    Charts    │  │   Filters    │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
└────────────────────────┬────────────────────────────────────┘
                         │ REST API
┌────────────────────────▼────────────────────────────────────┐
│                    Backend (Node.js/Express)                 │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │ Order API    │  │  KPI Service │  │ Alert Service│     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
└────────────────────────┬────────────────────────────────────┘
                         │
┌────────────────────────▼────────────────────────────────────┐
│                   Database (PostgreSQL)                      │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │   Orders     │  │  Daily KPIs  │  │  Dept Stats  │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
└─────────────────────────────────────────────────────────────┘
```

## 🚀 Tech Stack

### Frontend
- **React 18** with TypeScript
- **Material-UI (MUI)** for UI components
- **Recharts** for data visualization
- **React Query** for data fetching
- **React Router** for navigation
- **Axios** for API calls

### Backend
- **Node.js 18+** with Express
- **TypeScript** for type safety
- **PostgreSQL 14+** database
- **Prisma** ORM
- **JWT** for authentication
- **Winston** for logging
- **Jest** for testing

### DevOps
- **Docker** & Docker Compose
- **GitHub Actions** for CI/CD
- **Nginx** as reverse proxy
- **Prometheus** & Grafana for monitoring

## 📁 Project Structure

```
kpi-dashboard/
├── backend/                 # Backend API service
│   ├── src/
│   │   ├── controllers/    # Request handlers
│   │   ├── services/       # Business logic
│   │   ├── models/         # Data models
│   │   ├── routes/         # API routes
│   │   ├── middleware/     # Express middleware
│   │   ├── config/         # Configuration
│   │   └── utils/          # Utility functions
│   ├── tests/              # Backend tests
│   ├── Dockerfile
│   └── package.json
├── frontend/               # React frontend
│   ├── src/
│   │   ├── components/    # React components
│   │   ├── pages/         # Page components
│   │   ├── services/      # API services
│   │   ├── hooks/         # Custom hooks
│   │   ├── types/         # TypeScript types
│   │   ├── utils/         # Utility functions
│   │   └── App.tsx
│   ├── public/
│   ├── Dockerfile
│   └── package.json
├── database/              # Database scripts
│   ├── schema.sql
│   ├── seed_data.sql
│   ├── migrations/
│   └── README.md
├── infrastructure/        # Infrastructure as Code
│   ├── docker-compose.yml
│   ├── nginx/
│   ├── terraform/
│   └── kubernetes/
├── docs/                  # Documentation
│   ├── API.md
│   ├── ARCHITECTURE.md
│   └── DEPLOYMENT.md
├── .github/
│   └── workflows/         # CI/CD pipelines
├── USER_STORIES.md
└── README.md
```

## 🛠️ Prerequisites

- **Node.js** 18+ and npm/yarn
- **PostgreSQL** 14+
- **Docker** and Docker Compose (optional)
- **Git**

## 🚀 Quick Start

### 1. Clone the Repository

```bash
git clone <repository-url>
cd kpi-dashboard
```

### 2. Set Up Database

```bash
# Create database
createdb kpi_dashboard

# Run schema
psql -d kpi_dashboard -f database/schema.sql

# Load seed data (optional)
psql -d kpi_dashboard -f database/seed_data.sql
```

### 3. Set Up Backend

```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your database credentials
npm run dev
```

Backend will run on `http://localhost:3000`

### 4. Set Up Frontend

```bash
cd frontend
npm install
cp .env.example .env
# Edit .env with backend API URL
npm start
```

Frontend will run on `http://localhost:3001`

### 5. Using Docker (Alternative)

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

## 📝 Environment Variables

### Backend (.env)

```env
NODE_ENV=development
PORT=3000
DATABASE_URL=postgresql://user:password@localhost:5432/kpi_dashboard
JWT_SECRET=your-secret-key
JWT_EXPIRY=24h
CORS_ORIGIN=http://localhost:3001
LOG_LEVEL=info
```

### Frontend (.env)

```env
REACT_APP_API_URL=http://localhost:3000/api
REACT_APP_REFRESH_INTERVAL=300000
```

## 🧪 Testing

### Backend Tests

```bash
cd backend
npm test                 # Run all tests
npm run test:watch      # Watch mode
npm run test:coverage   # Coverage report
```

### Frontend Tests

```bash
cd frontend
npm test                # Run all tests
npm run test:coverage   # Coverage report
```

### E2E Tests

```bash
npm run test:e2e
```

## 📚 API Documentation

API documentation is available at:
- **Development**: http://localhost:3000/api-docs
- **Swagger UI**: Interactive API documentation

See [docs/API.md](docs/API.md) for detailed API documentation.

## 🔐 Authentication

The application uses JWT-based authentication:

1. Login with username/password
2. Receive JWT token
3. Include token in Authorization header: `Bearer <token>`
4. Token expires after 24 hours

### Default Users (Development)

| Username | Password | Role |
|----------|----------|------|
| admin | Password123! | ADMIN |
| sarah.manager | Password123! | MANAGER |
| alice.dept | Password123! | DEPARTMENT_HEAD |
| viewer1 | Password123! | VIEWER |

## 📊 Key Features

### Dashboard
- Real-time KPI metrics
- Interactive charts and graphs
- Date range filtering
- Department-wise breakdown
- Export to CSV/Excel

### Alerts
- Configurable threshold alerts
- Multiple notification channels (Email, Slack, SMS)
- Alert history and management
- Snooze functionality

### Reports
- Daily/Weekly/Monthly reports
- Custom date ranges
- Trend analysis
- Fallout reason analysis

### Administration
- User management
- Role-based access control
- System configuration
- Audit logs

## 🔧 Development

### Code Style

We use ESLint and Prettier for code formatting:

```bash
# Backend
cd backend
npm run lint
npm run format

# Frontend
cd frontend
npm run lint
npm run format
```

### Git Workflow

1. Create feature branch: `git checkout -b feature/your-feature`
2. Make changes and commit: `git commit -m "feat: your feature"`
3. Push to remote: `git push origin feature/your-feature`
4. Create Pull Request

### Commit Convention

We follow [Conventional Commits](https://www.conventionalcommits.org/):

- `feat:` New feature
- `fix:` Bug fix
- `docs:` Documentation changes
- `style:` Code style changes
- `refactor:` Code refactoring
- `test:` Test changes
- `chore:` Build/tooling changes

## 🚀 Deployment

### Production Build

```bash
# Backend
cd backend
npm run build
npm start

# Frontend
cd frontend
npm run build
# Serve build folder with nginx or similar
```

### Docker Deployment

```bash
docker-compose -f docker-compose.prod.yml up -d
```

### Cloud Deployment

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for cloud deployment guides:
- AWS deployment
- Azure deployment
- GCP deployment
- Kubernetes deployment

## 📈 Monitoring

### Application Metrics
- Prometheus metrics endpoint: `/metrics`
- Grafana dashboards included in `infrastructure/grafana/`

### Logging
- Structured JSON logging with Winston
- Log levels: error, warn, info, debug
- Logs stored in `logs/` directory

### Health Checks
- Backend health: `GET /health`
- Database health: `GET /health/db`

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

See [CONTRIBUTING.md](CONTRIBUTING.md) for detailed guidelines.

## 📄 License

This project is licensed under the MIT License - see [LICENSE](LICENSE) file.

## 👥 Team

- **Solution Architect**: [Your Name]
- **Backend Lead**: [Name]
- **Frontend Lead**: [Name]
- **DevOps Lead**: [Name]

## 📞 Support

- **Email**: support@company.com
- **Slack**: #kpi-dashboard-support
- **Documentation**: [Wiki Link]
- **Issue Tracker**: [GitHub Issues]

## 🗺️ Roadmap

### Phase 1 (Current)
- ✅ User stories and requirements
- ✅ Database schema design
- 🔄 Project setup and structure
- ⏳ Backend API implementation
- ⏳ Frontend dashboard implementation

### Phase 2
- ⏳ Alert system implementation
- ⏳ User authentication and authorization
- ⏳ Testing and QA
- ⏳ CI/CD pipeline

### Phase 3
- ⏳ Production deployment
- ⏳ Monitoring and observability
- ⏳ Performance optimization
- ⏳ Documentation

### Future Enhancements
- Mobile app
- Advanced analytics with ML
- Real-time WebSocket updates
- Multi-tenant support
- Custom report builder

## 📊 Performance Targets

| Metric | Target | Current |
|--------|--------|---------|
| Dashboard Load Time | < 2s | TBD |
| API Response Time (p95) | < 200ms | TBD |
| Uptime | 99.9% | TBD |
| Concurrent Users | 100+ | TBD |
| Orders/minute | 1000+ | TBD |

## 🙏 Acknowledgments

- React team for the amazing framework
- PostgreSQL community
- All open-source contributors

---

**Version**: 1.0.0  
**Last Updated**: 2026-05-21  
**Status**: In Development