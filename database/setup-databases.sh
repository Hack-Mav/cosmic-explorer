#!/bin/bash

# Database Setup Script for Cosmic Explorer Platform
# Sets up Neo4j, InfluxDB, and Redis databases

set -e

echo "🚀 Setting up Cosmic Explorer Platform Databases..."

# Start Docker containers
echo "📦 Starting database containers..."
docker-compose up -d neo4j influxdb redis

# Wait for services to be ready
echo "⏳ Waiting for databases to initialize..."
sleep 30

# Initialize Neo4j
echo "🔗 Initializing Neo4j graph database..."
./database/neo4j/docker-init.sh

# Initialize InfluxDB
echo "📊 Initializing InfluxDB time-series database..."
./database/influxdb/setup/init-influxdb.sh

echo "✅ Database setup complete!"
echo ""
echo "🌐 Access URLs:"
echo "  Neo4j Browser: http://localhost:7474"
echo "  InfluxDB UI: http://localhost:8086"
echo "  Redis: localhost:6379"
echo ""
echo "🔑 Credentials:"
echo "  Neo4j: neo4j / cosmicexplorer"
echo "  InfluxDB: admin / cosmicexplorer"