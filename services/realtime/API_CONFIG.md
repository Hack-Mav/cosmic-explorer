# Realtime Service - External API Configuration

## Environment Setup

1. Copy the example environment file:
```bash
cp .env.example .env
```

2. Configure your API keys:

### NASA API Key
- Get your key from: https://api.nasa.gov/
- Add to `.env`: `NASA_API_KEY=your-nasa-api-key`
- For testing, you can use `DEMO_KEY` (limited requests)

### MPC API Key
- Minor Planet Center doesn't have a public REST API
- Current implementation returns empty results
- Future implementation may require web scraping or FTP access

### JPL API Key
- JPL Small-Body Database API doesn't require authentication
- Leave `JPL_API_KEY` empty for now

## API Configuration Details

### NASA SSD API
- Base URL: `https://ssd-api.jpl.nasa.gov`
- Endpoints:
  - `/cad/api.html` - Close Approach Data
  - `/sbdb.api` - Small-Body Database Browser
- Rate Limit: 1000 requests/hour
- Authentication: API key optional for some endpoints

### MPC (Minor Planet Center)
- No public API available
- Current implementation: Returns empty results with warning
- Future options:
  - Web scraping of MPC lists
  - FTP data import
  - Manual CSV data import

### JPL SBDB API
- Base URL: `https://ssd-api.jpl.nasa.gov`
- Endpoint: `/sbdb.api`
- Rate Limit: 200 requests/hour
- Authentication: Not required for basic usage

## Sync Configuration

### Disable Auto-Refresh (Recommended for Development)
```env
AUTO_REFRESH_ENABLED=false
REFRESH_INTERVAL_MINUTES=60
```

### Enable for Production
```env
AUTO_REFRESH_ENABLED=true
REFRESH_INTERVAL_MINUTES=30
```

## Troubleshooting

### 400 Bad Request Errors
- Check API parameters are correct
- Verify object designations are valid
- Ensure proper date formatting

### 404 Not Found Errors
- Verify API endpoints are correct
- Check if service is available

### Rate Limiting
- Monitor request counts
- Adjust rate limits in `.env`
- Implement proper backoff strategies

## Testing APIs

### Test NASA API
```bash
curl "https://ssd-api.jpl.nasa.gov/cad/api.html?dist-max=10&date-min=2023-01-01&date-max=2023-12-31"
```

### Test JPL API
```bash
curl "https://ssd-api.jpl.nasa.gov/sbdb.api?des=Ceres&format=json"
```

## Security Notes

- Never commit actual API keys to version control
- Use environment variables for all sensitive data
- Rotate API keys regularly
- Monitor API usage for unusual activity
