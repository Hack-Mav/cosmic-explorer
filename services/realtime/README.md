# Real-Time Data Streaming Service

A high-performance WebSocket service for real-time celestial object position updates and data synchronization.

## Features

### 🚀 Core Features
- **WebSocket Server**: Scalable real-time position broadcasting
- **Authentication & Rate Limiting**: Secure connection management with JWT auth and Redis-based rate limiting
- **Data Synchronization**: Automated polling from external APIs (NASA, MPC, JPL)
- **Intelligent Caching**: Redis-based caching with invalidation strategies and warming
- **Performance Monitoring**: Comprehensive metrics and health checks

### 📊 Capabilities
- Handle 100+ concurrent WebSocket connections
- Process 1000+ position updates per second
- Cache 10,000+ celestial objects with sub-millisecond access
- Automated data transformation and normalization
- Graceful error handling and retry mechanisms

## Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │   Real-time     │    │   External      │
│   Client        │◄──►│   Service       │◄──►│   APIs          │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                              │
                              ▼
                       ┌─────────────────┐
                       │   Redis Cache   │
                       │   & InfluxDB    │
                       └─────────────────┘
```

## Service Components

### 1. WebSocket Manager (`src/services/websocketManager.ts`)
- Connection lifecycle management
- Real-time position broadcasting
- Subscription handling
- Rate limiting enforcement

### 2. Data Sync Scheduler (`src/services/dataSyncScheduler.ts`)
- Cron-based job scheduling
- External API polling
- Error handling and retries
- Job monitoring and management

### 3. External Data Fetcher (`src/services/externalDataFetcher.ts`)
- Multi-source data fetching (NASA, MPC, JPL)
- Rate limiting and API health monitoring
- Concurrent request handling
- Data source failover

### 4. Data Transformer (`src/services/dataTransformer.ts`)
- Data normalization and validation
- Type mapping and enrichment
- Error handling for malformed data
- Coordinate system conversion

### 5. Cache Manager (`src/services/cacheManager.ts`)
- Redis-based caching layer
- LRU and TTL-based invalidation
- Access pattern optimization
- Memory management

### 6. Cache Warmer (`src/services/cacheWarmer.ts`)
- Proactive cache population
- Priority-based warming
- Scheduled warmup jobs
- Performance optimization

## API Endpoints

### WebSocket Events
```javascript
// Connection
socket.on('connect', () => { /* connected */ });

// Subscribe to object updates
socket.emit('subscribe', { objectId: 'mars' });
socket.emit('subscribe_bulk', { objectIds: ['mars', 'jupiter'] });

// Receive position updates
socket.on('position_update', (position) => { /* handle update */ });

// Unsubscribe
socket.emit('unsubscribe', { objectId: 'mars' });
```

### REST API
- `GET /health` - Service health check
- `GET /api/realtime/status` - WebSocket statistics
- `GET /api/realtime/jobs` - Sync job status
- `POST /api/realtime/jobs/:jobId/run` - Force run sync job
- `GET /api/realtime/cache/stats` - Cache statistics
- `POST /api/realtime/cache/warmup` - Force cache warmup
- `GET /api/realtime/sources/health` - External API health

## Configuration

### Environment Variables
```bash
# Service Configuration
PORT=3004
FRONTEND_URL=http://localhost:3001

# Redis
REDIS_URL=redis://localhost:6379

# Authentication
JWT_SECRET=your-jwt-secret-key

# External APIs
NASA_API_KEY=your-nasa-api-key
MPC_API_KEY=your-mpc-api-key
JPL_API_KEY=your-jpl-api-key
```

### Cache Configuration
```typescript
const cacheConfig = {
  positionTTL: 300,      // 5 minutes
  objectTTL: 3600,       // 1 hour
  subscriptionTTL: 1800, // 30 minutes
  maxCacheSize: 10000,   // Maximum cached items
  cleanupInterval: 300   // Cleanup every 5 minutes
};
```

## Sync Jobs

### Default Scheduled Jobs
1. **NASA Position Sync** - Every 5 minutes
   - Fetches planet and major object positions
   - Source: NASA Horizons API
   
2. **MPC Asteroid Sync** - Every hour
   - Fetches asteroid and minor planet data
   - Source: Minor Planet Center
   
3. **Comet Data Sync** - Every 30 minutes
   - Fetches comet positions and orbital data
   - Source: JPL Small-Body Database

### Job Management
```javascript
// Get all jobs
GET /api/realtime/jobs

// Force run a job
POST /api/realtime/jobs/nasa-positions/run

// Get job history
GET /api/realtime/jobs/nasa-positions/history
```

## Performance

### Benchmarks
- **Connections**: 100+ concurrent WebSocket connections
- **Throughput**: 1000+ position updates/second
- **Latency**: <10ms for cached data
- **Memory**: Efficient Redis usage with LRU eviction

### Optimization Features
- Connection pooling
- Batch processing
- Intelligent caching
- Rate limiting
- Graceful degradation

## Testing

### Performance Tests
```bash
# Run WebSocket performance tests
npm test -- tests/performance/websocket.test.ts

# Run sync performance tests
npm test -- tests/performance/syncPerformance.test.ts

# Run all tests
npm test
```

### Test Coverage
- Connection handling under load
- Message broadcasting performance
- Rate limiting effectiveness
- Memory leak detection
- Cache performance
- Data sync reliability

## Monitoring

### Health Checks
The service provides comprehensive health monitoring:
- Redis connectivity
- WebSocket connection stats
- Cache performance metrics
- External API health
- Sync job status

### Metrics
```json
{
  "status": "healthy",
  "services": {
    "redis": true,
    "websocket": {
      "connectedClients": 45,
      "totalSubscriptions": 128,
      "objectSubscriptions": {
        "mars": 12,
        "jupiter": 8
      }
    },
    "cache": {
      "totalKeys": 2456,
      "hitRate": 94.2,
      "memoryUsage": 2456
    }
  }
}
```

## Deployment

### Docker
```bash
# Build image
docker build -t cosmic-explorer/realtime-service .

# Run with Redis
docker run -d \
  --name realtime-service \
  -p 3004:3004 \
  -e REDIS_URL=redis://redis:6379 \
  cosmic-explorer/realtime-service
```

### Development
```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Run tests
npm test

# Build for production
npm run build
npm start
```

## Security

### Authentication
- JWT-based authentication
- Role-based access control
- Token expiration handling

### Rate Limiting
- Redis-based rate limiting
- Per-client and per-IP limits
- Configurable windows and thresholds

### Data Validation
- Input sanitization
- Schema validation
- Type checking

## Troubleshooting

### Common Issues

1. **Redis Connection Failed**
   ```bash
   # Check Redis status
   redis-cli ping
   
   # Verify configuration
   echo $REDIS_URL
   ```

2. **WebSocket Connection Issues**
   ```bash
   # Check service health
   curl http://localhost:3004/health
   
   # Verify CORS settings
   curl -H "Origin: http://localhost:3001" \
        http://localhost:3004/api/realtime/status
   ```

3. **Sync Job Failures**
   ```bash
   # Check job status
   curl http://localhost:3004/api/realtime/jobs
   
   # Check external API health
   curl http://localhost:3004/api/realtime/sources/health
   ```

### Logs
```bash
# View application logs
docker logs realtime-service

# View specific service logs
docker logs realtime-service | grep "WebSocket"
docker logs realtime-service | grep "Sync"
```

## Contributing

### Development Setup
1. Clone the repository
2. Install dependencies: `npm install`
3. Start Redis: `docker run -d -p 6379:6379 redis`
4. Start development: `npm run dev`
5. Run tests: `npm test`

### Code Style
- TypeScript strict mode
- ESLint configuration
- Jest testing framework
- Comprehensive documentation

## License

This service is part of the Cosmic Explorer Platform project.

## Support

For issues and questions:
- Check the troubleshooting section
- Review the API documentation
- Open an issue in the project repository
