# NASA NeoWs API Setup Guide

## Quick Start

### 1. Get Your API Key

Visit https://api.nasa.gov/ and register for a free API key. You'll receive it instantly via email.

### 2. Configure Environment

```bash
# In services/realtime/.env
NASA_API_KEY=your_api_key_here

# Optional: Add fallback sources
JPL_API_KEY=your_jpl_key
MPC_API_KEY=your_mpc_key
ESA_API_KEY=your_esa_key
```

### 3. Test the API

```bash
# Test with DEMO_KEY (limited requests)
curl "https://api.nasa.gov/neo/rest/v1/feed?start_date=2024-01-01&end_date=2024-01-07&api_key=DEMO_KEY"

# Test with your API key
curl "https://api.nasa.gov/neo/rest/v1/feed?start_date=2024-01-01&end_date=2024-01-07&api_key=YOUR_API_KEY"
```

## NASA NeoWs API Endpoints

### Feed Endpoint
Get asteroids by closest approach date to Earth.

```
GET https://api.nasa.gov/neo/rest/v1/feed
```

**Parameters:**
- `start_date` (YYYY-MM-DD): Start date for search
- `end_date` (YYYY-MM-DD): End date for search
- `detailed` (true/false): Include orbital data (default: false)
- `api_key`: Your NASA API key

**Example:**
```bash
curl "https://api.nasa.gov/neo/rest/v1/feed?start_date=2024-01-01&end_date=2024-01-07&detailed=true&api_key=YOUR_API_KEY"
```

**Response:**
```json
{
  "links": { "next": "...", "prev": "..." },
  "element_count": 25,
  "near_earth_objects": {
    "2024-01-01": [
      {
        "links": { "self": "..." },
        "neo_reference_id": "2000433",
        "name": "(433) Eros",
        "name_limited": "Eros",
        "designation": "433",
        "nasa_jpl_url": "...",
        "absolute_magnitude_h": 10.4,
        "estimated_diameter": {
          "kilometers": { "estimated_diameter_min": 16.84, "estimated_diameter_max": 37.68 },
          "meters": { "estimated_diameter_min": 16840, "estimated_diameter_max": 37680 },
          "miles": { "estimated_diameter_min": 10.46, "estimated_diameter_max": 23.41 },
          "feet": { "estimated_diameter_min": 55249, "estimated_diameter_max": 123602 }
        },
        "is_potentially_hazardous_asteroid": false,
        "close_approach_data": [
          {
            "close_approach_date": "2024-01-01",
            "close_approach_date_full": "2024-Jan-01 00:00",
            "epoch_date_close_approach": 1704067200000,
            "relative_velocity": {
              "kilometers_per_second": "18.5",
              "kilometers_per_hour": "66600",
              "miles_per_hour": "41400"
            },
            "miss_distance": {
              "astronomical": "0.25",
              "kilometers": "37400000",
              "miles": "23200000"
            },
            "orbiting_body": "Earth"
          }
        ],
        "orbital_data": {
          "orbit_id": "433",
          "orbit_determination_date": "2024-01-01T00:00:00Z",
          "first_observation_date": "1893-10-29",
          "last_observation_date": "2024-01-01",
          "data_arc_in_days": 47627,
          "observations_used": 8041,
          "orbit_uncertainty": "0",
          "minimum_orbit_intersection": ".0002",
          "jupiter_tisserand_invariant": "4.581",
          "epoch_osculation": "2459310.5",
          "eccentricity": ".2226",
          "semi_major_axis": "1.458",
          "inclination": "10.83",
          "ascending_node_longitude": "304.29",
          "orbital_period": "643.1",
          "perihelion_distance": "1.133",
          "perihelion_argument": "178.8",
          "aphelion_distance": "1.783",
          "perihelion_time": "2459310.5",
          "mean_anomaly": "179.5",
          "mean_motion": ".5603",
          "equinox": "J2000"
        }
      }
    ]
  }
}
```

### Browse Endpoint
Get paginated list of all asteroids.

```
GET https://api.nasa.gov/neo/rest/v1/neo/browse
```

**Parameters:**
- `page` (0-based): Page number (default: 0)
- `api_key`: Your NASA API key

**Example:**
```bash
curl "https://api.nasa.gov/neo/rest/v1/neo/browse?page=0&api_key=YOUR_API_KEY"
```

### Lookup Endpoint
Get specific asteroid by NASA JPL ID.

```
GET https://api.nasa.gov/neo/rest/v1/neo/{asteroid_id}
```

**Parameters:**
- `asteroid_id`: NASA JPL small body ID (e.g., 2000433 for Eros)
- `api_key`: Your NASA API key

**Example:**
```bash
curl "https://api.nasa.gov/neo/rest/v1/neo/2000433?api_key=YOUR_API_KEY"
```

## Data Mapping

The platform maps NASA NeoWs data to internal CelestialObject format:

| NASA Field | Internal Field | Notes |
|------------|----------------|-------|
| neo_reference_id | id | Unique identifier |
| name | name | Object name |
| estimated_diameter.kilometers | physicalProperties.radius | Average diameter |
| is_potentially_hazardous_asteroid | classification | Hazard classification |
| close_approach_data[0].miss_distance.astronomical | coordinates.distance | Distance in AU |
| close_approach_data[0].close_approach_date | discoveryInfo.discoveryDate | Approach date |
| orbital_data.semi_major_axis | orbitalData.semiMajorAxis | Orbital element |
| orbital_data.eccentricity | orbitalData.eccentricity | Orbital element |
| orbital_data.inclination | orbitalData.inclination | Orbital element |
| orbital_data.orbital_period | orbitalData.orbitalPeriod | Orbital element |

## Rate Limits

- **Requests per hour**: 1000
- **Requests per day**: 40,000
- **Requests per second**: ~0.28

## Error Handling

### Common Errors

**400 Bad Request**
```json
{
  "error": {
    "code": "INVALID_REQUEST",
    "message": "Invalid date format. Use YYYY-MM-DD"
  }
}
```

**401 Unauthorized**
```json
{
  "error": {
    "code": "API_KEY_INVALID",
    "message": "Invalid API key"
  }
}
```

**429 Too Many Requests**
```json
{
  "error": {
    "code": "RATE_LIMIT_EXCEEDED",
    "message": "Rate limit exceeded. Try again later."
  }
}
```

## Implementation in Code

### Fetch Asteroids by Date Range
```typescript
import { ExternalDataFetcher } from './services/externalDataFetcher';

const fetcher = new ExternalDataFetcher();

// Get asteroids from January 2024
const asteroids = await fetcher.fetchData('nasa', 'asteroid', {
  dateRange: {
    start: new Date('2024-01-01'),
    end: new Date('2024-01-31')
  },
  useFallback: true
});

console.log(`Found ${asteroids.length} asteroids`);
asteroids.forEach(asteroid => {
  console.log(`${asteroid.name}: ${asteroid.coordinates.distance} AU`);
});
```

### Browse All Asteroids
```typescript
// Get first page of all asteroids
const asteroids = await fetcher.fetchData('nasa', 'comet', {
  offset: 0, // page number
  useFallback: true
});
```

### With Automatic Fallback
```typescript
try {
  // Tries NASA first, then JPL, then MPC, then ESA
  const data = await fetcher.fetchData('nasa', 'asteroid', {
    dateRange: {
      start: new Date('2024-01-01'),
      end: new Date('2024-01-07')
    }
  });
  
  console.log('Successfully fetched data:', data.length);
} catch (error) {
  console.error('All data sources failed:', error);
}
```

## Troubleshooting

### Issue: "Invalid API key"
- Verify API key is correct
- Check it's not expired
- Ensure no extra spaces in .env file

### Issue: "Invalid date format"
- Use YYYY-MM-DD format
- Ensure start_date ≤ end_date
- Don't use future dates

### Issue: "Rate limit exceeded"
- Wait before making more requests
- Use caching to reduce API calls
- Consider using fallback sources

### Issue: No data returned
- Check date range (may have no asteroids for that period)
- Try different date ranges
- Verify API key has access

## References

- **NASA API Portal**: https://api.nasa.gov/
- **NeoWs Documentation**: https://api.nasa.gov/neo/?api_key=DEMO_KEY
- **NASA JPL**: https://www.jpl.nasa.gov/
- **Near Earth Object Studies**: https://cneos.jpl.nasa.gov/

## Support

For issues:
1. Check the NASA API status page
2. Review error messages in logs
3. Verify API key and configuration
4. Check rate limits
5. Try fallback sources
6. Contact NASA API support

---

**Last Updated**: 2024
**Version**: 1.0
