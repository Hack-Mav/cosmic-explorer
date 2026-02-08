# External API Fallback Mechanism Guide

## Overview

The Cosmic Explorer Platform now includes a comprehensive fallback mechanism for external API integrations with circuit breaker pattern, caching, retry logic, and health monitoring. All APIs are properly configured with official endpoints and data mappings.

## Architecture

### 1. **Multiple Data Sources with Priority**

Each data source has a priority level and fallback sources configured:

```
Primary Sources (Priority 1-4):
├── NASA NeoWs API (Priority 1) - Official NASA Near Earth Object Web Service
│   ├── Feed: /neo/rest/v1/feed - Asteroids by closest approach date
│   └── Browse: /neo/rest/v1/neo/browse - Paginated asteroid data
├── JPL Small-Body Database (Priority 2) - Orbital and physical data
│   └── SBDB API: /sbdb.api - Asteroid orbital elements
├── Minor Planet Center (Priority 3) - Asteroid and comet data
│   └── Web Service: /iau/lists - MPC data lists
└── ESA API (Priority 4) - European Space Agency astronomical data
    └── Archive: /archive/adql/sync - ADQL queries
```

### 2. **Fallback Chain**

When a primary source fails, the system automatically tries fallback sources in order:

```
NASA fails → Try JPL → Try MPC → Try ESA
JPL fails → Try NASA → Try MPC
MPC fails → Try NASA → Try JPL
ESA fails → Try NASA → Try JPL
```

### 3. **Circuit Breaker Pattern**

Prevents cascading failures by temporarily disabling failing services:

- **Failure Threshold**: 5 consecutive failures
- **Reset Time**: 5 minutes
- **Status Tracking**: Monitors failures and recovery attempts

### 4. **Caching Layer**

Reduces API calls and improves resilience:

- **Cache TTL**: 1 hour (configurable)
- **Cache Key**: `source:objectType:dateRange:limit`
- **Automatic Expiration**: Stale data automatically removed

### 5. **Retry Logic with Exponential Backoff**

Handles transient failures gracefully:

- **Max Retries**: 3 attempts
- **Backoff Strategy**: 1s, 2s, 4s delays
- **Non-Retryable Errors**: 4xx HTTP errors (configuration issues)

## NASA NeoWs API Details

### Endpoints

**1. Feed Endpoint** - Get asteroids by closest approach date
```bash
GET https://api.nasa.gov/neo/rest/v1/feed
Parameters:
  - start_date: YYYY-MM-DD (default: 7 days ago)
  - end_date: YYYY-MM-DD (default: today)
  - detailed: true/false (include orbital data)
  - api_key: your_api_key
```

**2. Browse Endpoint** - Get paginated asteroid data
```bash
GET https://api.nasa.gov/neo/rest/v1/neo/browse
Parameters:
  - page: 0-based page number
  - api_key: your_api_key
```

**3. Lookup Endpoint** - Get specific asteroid by ID
```bash
GET https://api.nasa.gov/neo/rest/v1/neo/{asteroid_id}
Parameters:
  - api_key: your_api_key
```

### Response Format

The NeoWs API returns NEO (Near Earth Object) data with:
- **neo_reference_id**: Unique NASA JPL identifier
- **name**: Object name/designation
- **estimated_diameter**: Min/max diameter in km, m, miles, feet
- **is_potentially_hazardous_asteroid**: Boolean flag
- **close_approach_data**: Array of close approach events
  - close_approach_date: Date of approach
  - miss_distance: Distance in AU, km, miles
  - relative_velocity: Speed relative to Earth
- **orbital_data**: Orbital elements
  - semi_major_axis, eccentricity, inclination
  - orbital_period, perihelion_distance, aphelion_distance

## Configuration

### Environment Variables Required
```bash
# NASA API (required for primary source)
# Get free key at: https://api.nasa.gov/
NASA_API_KEY=your_nasa_api_key

# JPL API (optional - fallback source)
JPL_API_KEY=your_jpl_api_key

# MPC API (optional - fallback source)
MPC_API_KEY=your_mpc_api_key

# ESA API (optional - fallback source)
ESA_API_KEY=your_esa_api_key
```

### Rate Limiting Configuration

Each source has configured rate limits:

```typescript
// NASA SSD API: 1000 requests/hour
// JPL SBDB API: 200 requests/hour
// MPC: 100 requests/hour
// ESA: 500 requests/hour
```

## API Endpoints

### Realtime Service (`services/realtime`)

#### Fetch Data with Fallback

```typescript
const fetcher = new ExternalDataFetcher();

// Automatically tries fallback sources if primary fails
const data = await fetcher.fetchData('nasa', 'asteroid', {
  objectType: 'asteroid',
  dateRange: { start: new Date('2024-01-01'), end: new Date('2024-12-31') },
  limit: 100,
  useFallback: true // Enable fallback (default: true)
});
```

#### Health Check

```typescript
const health = await fetcher.checkDataSourcesHealth();
// Returns: { nasa: { healthy: true, latency: 150, ... }, ... }
```

#### Cache Management

```typescript
// Get cache statistics
const stats = fetcher.getCacheStats();
// { size: 5, entries: [...] }

// Clear cache for specific source
fetcher.clearCache('nasa');

// Clear all cache
fetcher.clearCache();
```

#### Circuit Breaker Status

```typescript
const status = fetcher.getCircuitBreakerStatus();
// {
//   nasa: { name: 'NASA SSD API', isOpen: false, failures: 0, ... },
//   jpl: { name: 'JPL Small-Body Database', isOpen: true, failures: 5, ... }
// }
```

### Catalog Service (`services/catalog`)

#### Sync with Fallback

```typescript
const service = new ExternalDataService();

// Sync with circuit breaker protection
const result = await service.syncNASAData();
// {
//   source: 'NASA',
//   objectsAdded: 10,
//   objectsUpdated: 5,
//   errors: [],
//   timestamp: Date,
//   duration: 1250 // milliseconds
// }
```

#### Sync All Sources

```typescript
const results = await service.syncAllSources();
// Returns array of SyncResult for each source
```

#### Circuit Breaker Management

```typescript
// Get status
const status = service.getCircuitBreakerStatus();

// Get sync history
const history = service.getSyncHistory();

// Reset specific circuit breaker
service.resetCircuitBreaker('nasa');

// Reset all circuit breakers
service.resetAllCircuitBreakers();
```

## Error Handling

### Automatic Fallback

```typescript
try {
  // Primary source fails
  const data = await fetcher.fetchData('nasa', 'asteroid');
  // System automatically:
  // 1. Records failure
  // 2. Tries JPL (fallback)
  // 3. If JPL fails, tries MPC
  // 4. If all fail, throws error
} catch (error) {
  console.error('All data sources failed:', error);
}
```

### Circuit Breaker Activation

```typescript
// After 5 failures in 1 minute:
// 1. Circuit breaker opens
// 2. Service returns cached data if available
// 3. Waits 5 minutes before retry
// 4. Logs recovery attempts
```

### Retry Logic

```typescript
// For transient failures (5xx errors):
// Attempt 1: Immediate
// Attempt 2: After 1 second
// Attempt 3: After 2 seconds
// Attempt 4: After 4 seconds

// For configuration errors (4xx):
// Fails immediately without retry
```

## Monitoring

### Health Check Endpoint

```bash
GET /api/realtime/sources/health
```

Response:
```json
{
  "nasa": {
    "healthy": true,
    "latency": 150,
    "circuitBreakerOpen": false,
    "failures": 0,
    "priority": 1
  },
  "jpl": {
    "healthy": false,
    "latency": -1,
    "circuitBreakerOpen": true,
    "failures": 5,
    "priority": 2,
    "error": "Connection timeout"
  }
}
```

### Cache Statistics

```bash
GET /api/realtime/cache/stats
```

Response:
```json
{
  "size": 3,
  "entries": [
    {
      "key": "nasa:asteroid:all:unlimited",
      "age": 1250,
      "ttl": 3600000
    }
  ]
}
```

### Circuit Breaker Status

```bash
GET /api/realtime/circuit-breaker/status
```

Response:
```json
{
  "nasa": {
    "name": "NASA SSD API",
    "isOpen": false,
    "failures": 0,
    "lastFailureTime": null,
    "nextRetryTime": null,
    "priority": 1
  }
}
```

## Best Practices

### 1. **Enable Fallback by Default**

```typescript
// Always enable fallback for production
const data = await fetcher.fetchData('nasa', 'asteroid', {
  useFallback: true // Default behavior
});
```

### 2. **Monitor Circuit Breaker Status**

```typescript
// Check health regularly
const health = await fetcher.checkDataSourcesHealth();
const failedSources = Object.entries(health)
  .filter(([_, h]) => !h.healthy);

if (failedSources.length > 0) {
  console.warn('Failed sources:', failedSources);
}
```

### 3. **Cache Management**

```typescript
// Clear cache periodically or on demand
setInterval(() => {
  fetcher.clearCache();
}, 3600000); // Every hour

// Or clear specific source
fetcher.clearCache('nasa');
```

### 4. **Error Logging**

```typescript
try {
  const data = await fetcher.fetchData('nasa', 'asteroid');
} catch (error) {
  console.error('Data fetch failed:', {
    source: 'nasa',
    error: error.message,
    timestamp: new Date(),
    circuitBreakerStatus: fetcher.getCircuitBreakerStatus()
  });
}
```

## Troubleshooting

### Circuit Breaker Stuck Open

**Problem**: Service keeps returning "circuit breaker is open"

**Solution**:
```typescript
// Reset the circuit breaker
service.resetCircuitBreaker('nasa');

// Or reset all
service.resetAllCircuitBreakers();
```

### Cache Not Updating

**Problem**: Getting stale data

**Solution**:
```typescript
// Clear cache for specific source
fetcher.clearCache('nasa');

// Or clear all cache
fetcher.clearCache();
```

### API Key Issues

**Problem**: Getting 401/403 errors

**Solution**:
1. Verify API key in `.env` file
2. Check API key validity with provider
3. Ensure correct header format
4. Reset circuit breaker after fixing

### Rate Limiting

**Problem**: Getting 429 Too Many Requests

**Solution**:
1. Check current request rate
2. Reduce polling frequency
3. Increase cache TTL
4. Use fallback sources for load distribution

## Performance Metrics

### Response Times

- **Cache Hit**: < 10ms
- **API Call (Success)**: 100-500ms
- **Fallback Attempt**: 100-500ms + retry delays
- **Circuit Breaker Check**: < 1ms

### Resource Usage

- **Memory (Cache)**: ~1-5MB per 1000 cached entries
- **CPU**: Minimal (async operations)
- **Network**: Reduced by caching (up to 90% reduction)

## Future Enhancements

1. **Persistent Cache**: Redis/Database backing
2. **Metrics Collection**: Prometheus integration
3. **Adaptive Retry**: Machine learning-based retry strategy
4. **Load Balancing**: Distribute requests across sources
5. **Data Validation**: Schema validation for API responses
6. **Compression**: Gzip compression for large responses

## Support

For issues or questions:

1. Check circuit breaker status
2. Review error logs
3. Verify API keys and configuration
4. Check API provider status pages
5. Contact support with diagnostic information

---

**Last Updated**: 2024
**Version**: 1.0
