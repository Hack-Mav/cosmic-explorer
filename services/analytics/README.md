# Cosmic Explorer Analytics Service

The Analytics Service provides comprehensive analysis and simulation capabilities for celestial objects, including physical property analysis, orbital mechanics simulations, and data overlay generation for visualization.

## Features

### 1. Physical Property Analysis
- Mass, density, and gravitational analysis
- Temperature and luminosity calculations
- Escape velocity and surface area computations
- Physical property classification and comparisons

### 2. Spectral Analysis
- Spectral line identification and element composition
- Temperature estimation from spectral data
- Stellar classification based on spectral characteristics
- Visualization data generation for spectral displays

### 3. Orbital Mechanics Simulation
- Kepler's laws implementation for orbital calculations
- Trajectory prediction algorithms
- N-body gravitational simulations
- Orbital velocity and period calculations
- Hill sphere and Roche limit calculations

### 4. Data Overlay Generation
- Radiation belt visualization data
- Magnetic field mapping and field line tracing
- Temperature map generation for celestial bodies
- Multi-layer overlay support for complex visualizations

## API Endpoints

### Physical Analysis
- `POST /api/v1/analytics/physical/analyze` - Analyze physical properties
- `POST /api/v1/analytics/physical/gravitational-force` - Calculate gravitational forces
- `POST /api/v1/analytics/physical/escape-velocity` - Calculate escape velocity
- `GET /api/v1/analytics/physical/constants` - Get physical constants

### Spectral Analysis
- `POST /api/v1/analytics/spectral/analyze` - Analyze spectral data
- `GET /api/v1/analytics/spectral/lines` - Get spectral line database

### Orbital Mechanics
- `POST /api/v1/analytics/orbital/period` - Calculate orbital period
- `POST /api/v1/analytics/orbital/trajectory` - Predict orbital trajectory
- `POST /api/v1/analytics/orbital/n-body` - Simulate N-body system
- `POST /api/v1/analytics/orbital/keplers-equation` - Solve Kepler's equation
- `POST /api/v1/analytics/orbital/velocity` - Calculate orbital velocity
- `POST /api/v1/analytics/orbital/gravitational-influence` - Calculate Hill sphere and Roche limit

### Data Overlays
- `POST /api/v1/analytics/overlay/radiation-belt` - Generate radiation belt overlay
- `POST /api/v1/analytics/overlay/magnetic-field` - Generate magnetic field overlay
- `POST /api/v1/analytics/overlay/temperature-map` - Generate temperature map overlay
- `POST /api/v1/analytics/overlay/multi-layer` - Generate multiple overlays
- `GET /api/v1/analytics/overlay/presets` - Get preset parameters
- `POST /api/v1/analytics/overlay/validate` - Validate parameters

## Installation

```bash
cd services/analytics
npm install
```

## Development

```bash
# Start development server
npm run dev

# Build the service
npm run build

# Run tests
npm test

# Start production server
npm start
```

## Configuration

Environment variables (see `.env.example`):

- `PORT` - Service port (default: 3003)
- `NODE_ENV` - Environment (development/production)
- `NEO4J_URI` - Neo4j database connection
- `REDIS_URL` - Redis cache connection
- `LOG_LEVEL` - Logging level

## Usage Examples

### Physical Analysis
```javascript
const response = await fetch('/api/v1/analytics/physical/analyze', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    object: {
      id: 'earth',
      name: 'Earth',
      physicalProperties: {
        mass: 5.972e24,
        radius: 6371,
        temperature: 288
      }
    }
  })
});
```

### Orbital Trajectory Prediction
```javascript
const response = await fetch('/api/v1/analytics/orbital/trajectory', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    elements: {
      semiMajorAxis: 1.0,
      eccentricity: 0.017,
      inclination: 0.0,
      longitudeOfAscendingNode: 0.0,
      argumentOfPeriapsis: 0.0,
      meanAnomalyAtEpoch: 0.0,
      epoch: '2024-01-01T00:00:00Z'
    },
    centralMass: 1.989e30,
    durationDays: 365,
    timeStepDays: 1
  })
});
```

### Data Overlay Generation
```javascript
const response = await fetch('/api/v1/analytics/overlay/multi-layer', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    planetMass: 5.972e24,
    planetRadius: 6371,
    magneticMoment: 8.0e22,
    solarDistance: 1.0,
    overlayTypes: ['radiation_belt', 'magnetic_field', 'temperature_map'],
    params: {
      resolution: 50,
      bounds: {
        min: { x: -20000000, y: -20000000, z: -20000000 },
        max: { x: 20000000, y: 20000000, z: 20000000 }
      }
    }
  })
});
```

## Architecture

The service is built with:
- **Express.js** - Web framework
- **TypeScript** - Type safety and modern JavaScript features
- **Zod** - Runtime type validation
- **Jest** - Testing framework

### Key Components

1. **PhysicalAnalysisService** - Core physics calculations
2. **SpectralAnalysisService** - Spectral data processing
3. **OrbitalMechanicsService** - Orbital simulations
4. **DataOverlayService** - Visualization data generation

## Testing

The service includes comprehensive unit tests covering:
- Physical property calculations
- Orbital mechanics algorithms
- Data overlay generation
- API endpoint validation

Run tests with: `npm test`

## Performance Considerations

- Overlay generation can be computationally intensive
- Use appropriate resolution settings for performance
- Consider caching results for frequently requested data
- N-body simulations scale with O(n²) complexity

## Contributing

1. Follow TypeScript best practices
2. Add tests for new functionality
3. Update documentation for API changes
4. Ensure all tests pass before submitting