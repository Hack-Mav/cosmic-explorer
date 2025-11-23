# Database Setup - Cosmic Explorer Platform

This directory contains the database configuration and setup scripts for the Cosmic Explorer Platform.

## Architecture

The platform uses three main databases:

- **Neo4j**: Graph database for celestial objects, relationships, and user data
- **InfluxDB**: Time-series database for astronomical data and system metrics
- **Redis**: Cache and session storage

## Quick Start

1. **Start all databases:**
   ```bash
   ./database/setup-databases.sh
   ```

2. **Access the databases:**
   - Neo4j Browser: http://localhost:7474
   - InfluxDB UI: http://localhost:8086
   - Redis: localhost:6379

## Neo4j Graph Database

### Schema
- **Nodes**: CelestialObject, User, Observation, Tour, Mission, ChemicalElement
- **Relationships**: ORBITS, OBSERVED, CREATED, REFERENCES, COMPOSED_OF
- **Spatial**: 3D coordinates with spatial indexing

### Seed Data
- Solar System objects (Sun, planets, Moon)
- Nearby stars (Proxima Centauri, Alpha Centauri, Sirius)
- Space missions (Hubble, Voyager, JWST)
- Sample users and observations

## InfluxDB Time-Series Database

### Buckets
- `object-positions`: Real-time celestial object positions
- `system-metrics`: Performance and usage metrics
- `api-requests`: API logging and rate limiting
- `user-activity`: User interaction analytics
- `external-data`: Raw data from external APIs

### Retention Policies
- Positions: 1 year
- Metrics: 90 days
- API logs: 30 days
- User activity: 180 days
- External data: 2 years

## Development

### Manual Setup

If you need to set up databases individually:

```bash
# Start containers
docker-compose up -d

# Initialize Neo4j
./database/neo4j/docker-init.sh

# Initialize InfluxDB
./database/influxdb/setup/init-influxdb.sh
```

### Reset Databases

```bash
# Stop containers and remove volumes
docker-compose down -v

# Restart setup
./database/setup-databases.sh
```