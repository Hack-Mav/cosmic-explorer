# Catalog Service

The Catalog Service provides CRUD operations and advanced querying capabilities for celestial objects in the Cosmic Explorer Platform. It uses Neo4j graph database for storing celestial objects with spatial relationships and supports complex spatial queries.

## Features

- **CRUD Operations**: Create, read, update, and delete celestial objects
- **Data Validation**: Comprehensive validation using Zod schemas for astronomical properties
- **Spatial Queries**: Find nearby celestial objects using Neo4j spatial functions
- **Advanced Filtering**: Filter by object type, distance, mass, and other properties
- **Pagination**: Efficient pagination for large result sets
- **Search**: Autocomplete search by object name

## API Endpoints

### Celestial Objects

#### Create Object
```
POST /api/catalog/objects
```

Request body:
```json
{
  "name": "Earth",
  "alternativeNames": ["Terra", "Blue Planet"],
  "type": "planet",
  "classification": "Terrestrial Planet",
  "coordinates": {
    "rightAscension": 0.0,
    "declination": 0.0,
    "distance": 0.0
  },
  "physicalProperties": {
    "mass": 5.972e24,
    "radius": 6371.0,
    "density": 5514.0,
    "gravity": 9.81,
    "temperature": 288.0
  },
  "discoveryInfo": {
    "relatedMissions": []
  },
  "visualizationData": {
    "thumbnailUrl": "https://example.com/earth.jpg",
    "textureUrls": []
  }
}
```

#### Get Object by ID
```
GET /api/catalog/objects/:id
```

#### Get All Objects (with filtering and pagination)
```
GET /api/catalog/objects?page=1&limit=50&type=planet&minDistance=0&maxDistance=100
```

Query parameters:
- `page`: Page number (default: 1)
- `limit`: Items per page (default: 50)
- `query`: Search query for name
- `type`: Filter by object type
- `minDistance`: Minimum distance in light years
- `maxDistance`: Maximum distance in light years
- `minMass`: Minimum mass in kg
- `maxMass`: Maximum mass in kg

#### Update Object
```
PUT /api/catalog/objects/:id
```

#### Delete Object
```
DELETE /api/catalog/objects/:id
```

### Spatial Queries

#### Find Nearby Objects
```
GET /api/catalog/nearby?rightAscension=0&declination=0&distance=0&radius=10&limit=10
```

Query parameters:
- `rightAscension`: Right ascension in degrees (0-360)
- `declination`: Declination in degrees (-90 to 90)
- `distance`: Distance in light years
- `radius`: Search radius in light years
- `limit`: Maximum number of results (default: 10)

### Search

#### Autocomplete Search
```
GET /api/search/autocomplete?q=ear&limit=10
```

Query parameters:
- `q`: Search query (minimum 2 characters)
- `limit`: Maximum number of results (default: 10)

Response:
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "name": "Earth",
      "type": "planet",
      "distance": 0.0
    }
  ],
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

#### Advanced Search with Filters
```
GET /api/search/advanced?query=star&types=star,planet&minDistance=0&maxDistance=100&sortBy=distance&sortOrder=asc&page=1&limit=50
```

Query parameters:
- `query`: Text search query
- `types`: Comma-separated list of object types
- `minDistance`: Minimum distance in light years
- `maxDistance`: Maximum distance in light years
- `minMass`: Minimum mass in kg
- `maxMass`: Maximum mass in kg
- `minRadius`: Minimum radius in km
- `maxRadius`: Maximum radius in km
- `minTemperature`: Minimum temperature in Kelvin
- `maxTemperature`: Maximum temperature in Kelvin
- `spectralClass`: Spectral classification (O, B, A, F, G, K, M)
- `discoveryDateStart`: Discovery date range start
- `discoveryDateEnd`: Discovery date range end
- `sortBy`: Sort field (name, distance, mass, radius, temperature, discoveryDate)
- `sortOrder`: Sort order (asc, desc)
- `page`: Page number (default: 1)
- `limit`: Items per page (default: 50)

#### Get Filter Suggestions
```
GET /api/search/filters
```

Returns available filter options including object types, spectral classes, and value ranges.

#### Search by Name (Legacy)
```
GET /api/catalog/search?q=earth&limit=20
```

Query parameters:
- `q`: Search query
- `limit`: Maximum number of results (default: 20)

### External Data Synchronization

#### Sync NASA Data
```
POST /api/sync/nasa
```

Triggers manual synchronization from NASA APIs (NEO feed, Mars data).

#### Sync ESA Data
```
POST /api/sync/esa
```

Triggers manual synchronization from ESA archives (placeholder).

#### Sync Minor Planet Center Data
```
POST /api/sync/mpc
```

Triggers manual synchronization from Minor Planet Center (placeholder).

#### Sync All Sources
```
POST /api/sync/all
```

Triggers synchronization from all configured external data sources.

#### Get Sync Status
```
GET /api/sync/status
```

Returns the last sync time for each data source.

Response:
```json
{
  "success": true,
  "data": [
    {
      "source": "NASA",
      "lastSync": "2024-01-01T00:00:00.000Z"
    },
    {
      "source": "ESA",
      "lastSync": null
    },
    {
      "source": "MPC",
      "lastSync": null
    }
  ],
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

## Environment Variables

Create a `.env` file based on `.env.example`:

```env
# Server Configuration
PORT=3001
NODE_ENV=development

# Neo4j Configuration
NEO4J_URI=bolt://localhost:7687
NEO4J_USERNAME=neo4j
NEO4J_PASSWORD=password

# Redis Configuration
REDIS_URL=redis://localhost:6379

# External Data Sources
NASA_API_KEY=DEMO_KEY

# Auto-refresh Configuration
AUTO_REFRESH_ENABLED=false
REFRESH_INTERVAL_MINUTES=60
```

### NASA API Key

To use NASA APIs, you can:
1. Use the `DEMO_KEY` for testing (rate limited to 30 requests per hour)
2. Get a free API key from https://api.nasa.gov/ (rate limited to 1000 requests per hour)

### Auto-refresh

Set `AUTO_REFRESH_ENABLED=true` to enable automatic data synchronization. The service will sync data from all external sources at the interval specified by `REFRESH_INTERVAL_MINUTES`.

## Running the Service

### Development
```bash
npm run dev
```

### Production
```bash
npm run build
npm start
```

## Testing

### Running Tests
```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Generate coverage report
npm run test:coverage
```

### Test Structure
The catalog service includes comprehensive integration tests organized into:

- **Integration Tests** (`src/__tests__/integration/`)
  - `catalog.integration.test.ts` - CRUD operations and spatial queries
  - `search.integration.test.ts` - Search and filtering functionality
  - `external-api.integration.test.ts` - External API integration with mocking

- **End-to-End Tests** (`src/__tests__/e2e/`)
  - `full-workflow.test.ts` - Complete user workflows and performance testing

- **Test Utilities** (`src/__tests__/utils/`)
  - `test-helpers.ts` - Helper functions for creating test data

### Test Configuration
- Uses Jest with TypeScript support
- Test environment: Node.js
- Timeout: 30 seconds for integration tests
- Mocked external API calls to avoid rate limits
- In-memory database for test isolation

### Coverage Reports
Coverage reports are generated in the `coverage/` directory:
- HTML report: `coverage/lcov-report/index.html`
- LCOV format: `coverage/lcov.info`
- Text summary in console

## Architecture

### Components

- **Controllers**: Handle HTTP requests and responses
- **Services**: Business logic layer
- **Repositories**: Data access layer with Neo4j integration
- **Validation**: Zod schemas for data validation
- **Middleware**: Error handling and request processing

### Database Schema

The service uses Neo4j graph database with the following node structure:

```cypher
CREATE (obj:CelestialObject {
  id: string,
  name: string,
  alternativeNames: [string],
  type: string,
  coordinates: point,
  rightAscension: float,
  declination: float,
  distance: float,
  mass: float,
  radius: float,
  // ... other properties
})
```

### Spatial Queries

The service converts spherical coordinates (right ascension, declination, distance) to Cartesian coordinates (x, y, z) for Neo4j spatial indexing:

- X = distance × cos(declination) × cos(rightAscension)
- Y = distance × cos(declination) × sin(rightAscension)
- Z = distance × sin(declination)

This enables efficient spatial queries using Neo4j's `point.distance()` function.

## Error Handling

The service provides structured error responses:

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Error message",
    "details": {},
    "timestamp": "2024-01-01T00:00:00.000Z",
    "requestId": "uuid"
  }
}
```

Error codes:
- `VALIDATION_ERROR`: Invalid request data
- `DATABASE_ERROR`: Database operation failed
- `INTERNAL_SERVER_ERROR`: Unexpected error

## Features Implemented

### Task 4.1: CRUD Operations
- ✅ Create, read, update, and delete celestial objects
- ✅ Data validation for astronomical properties using Zod schemas
- ✅ Spatial queries using Neo4j spatial functions and Cypher
- ✅ Coordinate conversion from spherical to Cartesian for spatial indexing

### Task 4.2: Advanced Search and Filtering
- ✅ Autocomplete search functionality with Redis caching
- ✅ Advanced filtering by object type, properties, and location
- ✅ Multiple filter criteria (distance, mass, radius, temperature, spectral class, discovery date)
- ✅ Pagination for large result sets
- ✅ Sorting by multiple fields (name, distance, mass, radius, temperature, discovery date)
- ✅ Filter suggestions endpoint

### Task 4.3: External Data Integration
- ✅ NASA API integration for real-time data
  - Near Earth Object (NEO) feed integration
  - Mars data synchronization
- ✅ ESA and Minor Planet Center data synchronization (placeholder)
- ✅ Automated data refresh mechanisms with configurable intervals
- ✅ Manual sync endpoints for admin control
- ✅ Sync status tracking and history

### Task 4.4: Integration Tests
- ✅ Comprehensive integration tests for catalog service
- ✅ Search and filtering functionality tests
- ✅ External API integration tests with mocking
- ✅ End-to-end workflow tests
- ✅ Performance and load testing
- ✅ Error handling and edge case testing

## Requirements Validation

This implementation satisfies the following requirements:

- **Requirement 1.1**: Real-time data integration from external sources ✅
- **Requirement 1.2**: Automated data refresh mechanisms ✅
- **Requirement 2.1**: Search functionality with autocomplete ✅
- **Requirement 2.2**: Filtering by object type and properties ✅
- **Requirement 2.3**: Pagination for large result sets ✅
- **Requirement 2.4**: Advanced search with multiple filter criteria ✅
- **Requirement 8.2**: Manual and automated data synchronization ✅
- **Requirement 8.4**: Data validation for astronomical accuracy ✅
