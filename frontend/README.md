# KPI Dashboard Frontend

React-based frontend application for the KPI Reporting Dashboard.

## Features

- 📊 Real-time KPI metrics and visualizations
- 📈 Interactive charts (Line, Bar, Pie)
- 🔐 JWT-based authentication
- 📱 Responsive design (mobile, tablet, desktop)
- 🎨 Material-UI components
- ⚡ React Query for data fetching
- 🔄 Auto-refresh every 5 minutes
- 📅 Date range filtering

## Tech Stack

- **React 18** with TypeScript
- **Material-UI (MUI)** - UI components
- **Recharts** - Data visualization
- **React Query** - Data fetching and caching
- **React Router** - Navigation
- **Axios** - HTTP client
- **date-fns** - Date utilities

## Prerequisites

- Node.js 18+
- npm or yarn

## Installation

```bash
# Install dependencies
npm install

# Copy environment file
cp .env.example .env

# Edit .env with your backend API URL
```

## Development

```bash
# Start development server
npm start

# Runs on http://localhost:3001
```

## Build

```bash
# Create production build
npm run build

# Output in /build directory
```

## Testing

```bash
# Run tests
npm test

# Run tests with coverage
npm run test:coverage
```

## Project Structure

```
frontend/
├── public/              # Static files
├── src/
│   ├── components/      # Reusable components
│   │   ├── Auth/       # Authentication components
│   │   ├── Dashboard/  # Dashboard widgets
│   │   └── Layout/     # Layout components
│   ├── contexts/       # React contexts
│   ├── pages/          # Page components
│   ├── services/       # API services
│   ├── types/          # TypeScript types
│   ├── config/         # Configuration
│   ├── utils/          # Utility functions
│   ├── App.tsx         # Main app component
│   ├── index.tsx       # Entry point
│   └── theme.ts        # MUI theme
├── package.json
└── tsconfig.json
```

## Environment Variables

```env
REACT_APP_API_URL=http://localhost:3000/api/v1
REACT_APP_REFRESH_INTERVAL=300000
```

## Available Scripts

- `npm start` - Start development server
- `npm run build` - Create production build
- `npm test` - Run tests
- `npm run lint` - Run ESLint
- `npm run format` - Format code with Prettier

## Features Overview

### Authentication
- Login page with username/password
- JWT token management
- Protected routes
- Auto-redirect on token expiry

### Dashboard
- Daily order summary KPI cards
- Trend charts (7-day view)
- Department fallout breakdown
- Top fallout reasons
- Date range filtering

### Responsive Design
- Mobile-first approach
- Collapsible sidebar on mobile
- Touch-friendly interactions
- Optimized for all screen sizes

## Browser Support

- Chrome (last 2 versions)
- Firefox (last 2 versions)
- Safari (last 2 versions)
- Edge (last 2 versions)

## License

MIT