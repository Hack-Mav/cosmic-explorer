#!/bin/bash

# InfluxDB Initialization Script for Cosmic Explorer Platform
# Sets up buckets, retention policies, and data ingestion pipelines

set -e

echo "🚀 Initializing InfluxDB for Cosmic Explorer Platform..."

# InfluxDB connection parameters
INFLUX_URL="http://localhost:8086"
INFLUX_TOKEN=""
INFLUX_ORG="cosmic-explorer"

# Wait for InfluxDB to be ready
echo "⏳ Waiting for InfluxDB to start..."
until curl -f ${INFLUX_URL}/health > /dev/null 2>&1; do
  echo "Waiting for InfluxDB..."
  sleep 2
done

echo "✅ InfluxDB is ready!"

# Get authentication token (for development setup)
echo "🔑 Setting up authentication..."
INFLUX_TOKEN=$(influx auth list --host ${INFLUX_URL} --json | jq -r '.[0].token' 2>/dev/null || echo "")

if [ -z "$INFLUX_TOKEN" ]; then
  echo "Creating initial setup..."
  influx setup \
    --host ${INFLUX_URL} \
    --org ${INFLUX_ORG} \
    --bucket astronomical-data \
    --username admin \
    --password cosmicexplorer \
    --force
  
  INFLUX_TOKEN=$(influx auth list --host ${INFLUX_URL} --json | jq -r '.[0].token')
fi

echo "📊 Creating buckets and retention policies..."

# Create buckets for different data types
echo "Creating object-positions bucket..."
influx bucket create \
  --host ${INFLUX_URL} \
  --token ${INFLUX_TOKEN} \
  --org ${INFLUX_ORG} \
  --name object-positions \
  --retention 8760h \
  --description "Real-time celestial object positions and trajectories" || true

echo "Creating system-metrics bucket..."
influx bucket create \
  --host ${INFLUX_URL} \
  --token ${INFLUX_TOKEN} \
  --org ${INFLUX_ORG} \
  --name system-metrics \
  --retention 2160h \
  --description "System performance and usage metrics" || true

echo "Creating api-requests bucket..."
influx bucket create \
  --host ${INFLUX_URL} \
  --token ${INFLUX_TOKEN} \
  --org ${INFLUX_ORG} \
  --name api-requests \
  --retention 720h \
  --description "API request logging and rate limiting data" || true

echo "Creating user-activity bucket..."
influx bucket create \
  --host ${INFLUX_URL} \
  --token ${INFLUX_TOKEN} \
  --org ${INFLUX_ORG} \
  --name user-activity \
  --retention 4320h \
  --description "User interaction and engagement analytics" || true

echo "Creating external-data bucket..."
influx bucket create \
  --host ${INFLUX_URL} \
  --token ${INFLUX_TOKEN} \
  --org ${INFLUX_ORG} \
  --name external-data \
  --retention 17520h \
  --description "Raw data from external astronomical APIs" || true

# Create continuous queries for data aggregation
echo "📈 Setting up continuous queries..."

# Daily aggregation for object positions
influx task create \
  --host ${INFLUX_URL} \
  --token ${INFLUX_TOKEN} \
  --org ${INFLUX_ORG} \
  --file /docker-entrypoint-initdb.d/tasks/daily-position-aggregation.flux || true

# Hourly system metrics aggregation
influx task create \
  --host ${INFLUX_URL} \
  --token ${INFLUX_TOKEN} \
  --org ${INFLUX_ORG} \
  --file /docker-entrypoint-initdb.d/tasks/hourly-metrics-aggregation.flux || true

# API usage analytics
influx task create \
  --host ${INFLUX_URL} \
  --token ${INFLUX_TOKEN} \
  --org ${INFLUX_ORG} \
  --file /docker-entrypoint-initdb.d/tasks/api-usage-analytics.flux || true

echo "🔍 Verifying InfluxDB setup..."

# List buckets
echo "📋 Available buckets:"
influx bucket list --host ${INFLUX_URL} --token ${INFLUX_TOKEN} --org ${INFLUX_ORG}

# List tasks
echo "⚙️ Scheduled tasks:"
influx task list --host ${INFLUX_URL} --token ${INFLUX_TOKEN} --org ${INFLUX_ORG}

echo "🎉 InfluxDB initialization complete!"
echo "🌐 InfluxDB UI: http://localhost:8086"
echo "🏢 Organization: ${INFLUX_ORG}"
echo "👤 Username: admin"
echo "🔑 Password: cosmicexplorer"
echo "🎫 Token: ${INFLUX_TOKEN}"

# Save token to file for other services
echo ${INFLUX_TOKEN} > /tmp/influxdb-token.txt
echo "💾 Token saved to /tmp/influxdb-token.txt"