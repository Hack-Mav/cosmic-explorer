# Cosmic Explorer Platform

Interactive real-time astronomy platform for exploring the cosmos through live data streams, detailed catalogs, analytical tools, and immersive visualizations.

## Project Structure

This is a monorepo containing the complete Cosmic Explorer Platform:

```
cosmic-explorer-platform/
├── apps/
│   └── frontend/          # React frontend application
├── services/
│   ├── auth/             # Authentication service
│   ├── catalog/          # Celestial object catalog service
│   └── realtime/         # Real-time data streaming service
├── packages/
│   ├── shared/           # Shared utilities and constants
│   └── types/            # TypeScript type definitions
└── docker-compose.yml    # Local development environment
```

## Prerequisites

- Node.js 18+ and npm 9+
- Docker and Docker Compose
- Git

## Quick Start

1. **Clone and install dependencies:**
   ```bash
   git clone <repository-url>
   cd cosmic-explorer-platform
   npm install
   ```

2. **Set up environment variables:**
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

3. **Start development databases:**
   ```bash
   npm run docker:up
   ```

4. **Start all services in development mode:**
   ```bash
   npm run dev
   ```

5. **Access the application:**
   - Frontend: http://localhost:3001
   - Auth Service: http://localhost:3000
   - Catalog Service: http://localhost:3001
   - Real-time Service: http://localhost:3002
   - Neo4j Browser: http://localhost:7474
   - InfluxDB UI: http://localhost:8086

## Development

### Available Scripts

- `npm run dev` - Start all services in development mode
- `npm run build` - Build all packages and services
- `npm run test` - Run tests across all packages
- `npm run lint` - Lint all code
- `npm run format` - Format code with Prettier

### Database Setup

The development environment includes:

- **Neo4j**: Graph database for celestial objects and relationships
- **Redis**: Caching and session storage
- **InfluxDB**: Time-series astronomical data

Access credentials are in the docker-compose.yml file.

### Code Quality

The project uses:
- **TypeScript** for type safety
- **ESLint** for code linting
- **Prettier** for code formatting
- **Husky** for git hooks (to be added)

### Testing

- Frontend: Vitest + React Testing Library
- Backend: Jest
- E2E: Playwright (to be added)

## Architecture

The platform follows a microservices architecture:

- **Frontend**: React 18 with CesiumJS for 3D visualization
- **Backend Services**: Node.js with Express
- **Databases**: Neo4j (graph), Redis (cache), InfluxDB (time-series)
- **Real-time**: WebSocket connections for live data
- **Deployment**: Google Cloud App Engine (production)

## Contributing

1. Create a feature branch
2. Make your changes
3. Run tests and linting
4. Submit a pull request

## License

[License information to be added]