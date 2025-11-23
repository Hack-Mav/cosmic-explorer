# Cosmic Explorer Export Service

The Export Service provides comprehensive data export capabilities and API access for the Cosmic Explorer Platform. It supports multiple export formats, real-time GraphQL queries, and comprehensive analytics tracking.

## Features

### Data Export System
- **Multi-format exports**: CSV, JSON, and XML formats
- **Batch processing**: Handles large datasets efficiently
- **File management**: Automatic file generation and storage
- **Progress tracking**: Real-time export job monitoring
- **Expiration handling**: Automatic cleanup of old export files

### API Endpoints
- **GraphQL API**: Flexible querying with Apollo Server
- **REST API**: Standard CRUD operations
- **OpenAPI Documentation**: Comprehensive API documentation
- **Real-time subscriptions**: WebSocket-based live updates

### Authentication & Security
- **JWT-based authentication**: Secure token-based access
- **Role-based access control**: Different permissions for user roles
- **Rate limiting**: Redis-based rate limiting with user-specific limits
- **Usage analytics**: Comprehensive tracking and monitoring

## API Endpoints

### REST API
- `POST /api/v1/export` - Create new export job
- `GET /api/v1/export/:jobId` - Get export job status
- `GET /api/v1/export/:jobId/download` - Download completed export
- `GET /api/v1/export/user/history` - Get user's export history

### GraphQL API
- `/graphql` - GraphQL endpoint with introspection and playground

### Analytics API
- `GET /api/v1/analytics/usage` - System usage metrics (admin only)
- `GET /api/v1/analytics/exports` - Export metrics (admin only)
- `GET /api/v1/analytics/health` - System health status (admin only)
- `GET /api/v1/analytics/user/:userId?` - User statistics

### Documentation
- `/api-docs` - OpenAPI/Swagger documentation
- `/health` - Health check endpoint

## Rate Limits

### By User Role
- **Admin**: 100 exports/hour, 10,000 GraphQL queries/hour
- **Researcher**: 10 exports/hour, 5,000 GraphQL queries/hour
- **Registered**: 5 exports/hour, 2,000 GraphQL queries/hour
- **Guest**: No exports, 100 GraphQL queries/hour

### Download Limits
- 50 downloads per 15 minutes per user

## Environment Variables

```env
PORT=3005
NODE_ENV=development

# Database Configuration
NEO4J_URI=bolt://localhost:7687
NEO4J_USERNAME=neo4j
NEO4J_PASSWORD=password
REDIS_URL=redis://localhost:6379

# JWT Configuration
JWT_SECRET=your-jwt-secret-key
JWT_EXPIRES_IN=24h

# Rate Limiting
RATE_LIMIT_WINDOW_MS=3600000
RATE_LIMIT_MAX_REQUESTS=1000

# File Storage
EXPORT_STORAGE_PATH=./exports
MAX_EXPORT_SIZE_MB=100

# API Configuration
API_VERSION=v1
CORS_ORIGIN=http://localhost:3000
```

## Usage Examples

### Creating an Export Job
```bash
curl -X POST http://localhost:3005/api/v1/export \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "format": "json",
    "filter": {
      "objectTypes": ["STAR", "PLANET"],
      "properties": {
        "minMass": 1000000
      }
    },
    "limit": 1000
  }'
```

### GraphQL Query
```graphql
query GetCelestialObjects($filter: CelestialObjectFilter) {
  celestialObjects(filter: $filter) {
    objects {
      id
      name
      type
      coordinates {
        rightAscension
        declination
        distance
      }
      physicalProperties {
        mass
        radius
        temperature
      }
    }
    total
    hasMore
  }
}
```

### Checking Export Status
```bash
curl -X GET http://localhost:3005/api/v1/export/JOB_ID \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## Development

### Installation
```bash
cd services/export
npm install
```

### Running the Service
```bash
# Development mode
npm run dev

# Production mode
npm run build
npm start
```

### Testing
```bash
# Run tests
npm test

# Run tests with coverage
npm run test:coverage

# Watch mode
npm run test:watch
```

### Building
```bash
npm run build
```

## Architecture

The service follows a modular architecture:

- **Controllers**: Handle HTTP requests and responses
- **Services**: Business logic and data processing
- **Middleware**: Authentication, rate limiting, analytics
- **Exporters**: Format-specific export implementations
- **GraphQL**: Schema definitions and resolvers
- **Database**: Neo4j and Redis connection management

## Monitoring

The service provides comprehensive monitoring through:

- **Usage Analytics**: API request tracking and metrics
- **Export Metrics**: Export job statistics and performance
- **System Health**: Resource usage and error rates
- **Rate Limiting**: Request throttling and abuse prevention

## Security

Security features include:

- **JWT Authentication**: Secure token-based authentication
- **Role-based Access**: Different permissions for different user types
- **Rate Limiting**: Prevents API abuse and ensures fair usage
- **Input Validation**: Comprehensive request validation
- **CORS Protection**: Cross-origin request security
- **Helmet Security**: HTTP security headers