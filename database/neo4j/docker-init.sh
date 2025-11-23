#!/bin/bash

# Neo4j Database Initialization Script for Docker
# Cosmic Explorer Platform

set -e

echo "🚀 Initializing Neo4j Database for Cosmic Explorer Platform..."

# Wait for Neo4j to be ready
echo "⏳ Waiting for Neo4j to start..."
until cypher-shell -u neo4j -p cosmicexplorer "RETURN 1;" > /dev/null 2>&1; do
  echo "Waiting for Neo4j..."
  sleep 2
done

echo "✅ Neo4j is ready!"

# Set up database schema
echo "📊 Setting up database schema..."

# Create constraints and indexes
echo "Creating constraints and indexes..."
cypher-shell -u neo4j -p cosmicexplorer -f /var/lib/neo4j/import/schema/01-constraints.cypher

# Set up spatial configuration
echo "Configuring spatial capabilities..."
cypher-shell -u neo4j -p cosmicexplorer -f /var/lib/neo4j/import/schema/04-spatial-setup.cypher

# Load seed data
echo "Loading seed data..."
cypher-shell -u neo4j -p cosmicexplorer -f /var/lib/neo4j/import/seed/01-chemical-elements.cypher
cypher-shell -u neo4j -p cosmicexplorer -f /var/lib/neo4j/import/seed/02-missions.cypher
cypher-shell -u neo4j -p cosmicexplorer -f /var/lib/neo4j/import/seed/03-solar-system.cypher
cypher-shell -u neo4j -p cosmicexplorer -f /var/lib/neo4j/import/seed/04-nearby-stars.cypher
cypher-shell -u neo4j -p cosmicexplorer -f /var/lib/neo4j/import/seed/05-sample-users.cypher

# Verify setup
echo "🔍 Verifying database setup..."
cypher-shell -u neo4j -p cosmicexplorer "SHOW CONSTRAINTS;"
cypher-shell -u neo4j -p cosmicexplorer "SHOW INDEXES;"

# Display node counts
echo "📈 Database statistics:"
cypher-shell -u neo4j -p cosmicexplorer "MATCH (n) RETURN labels(n) AS nodeType, count(n) AS count ORDER BY count DESC;"

echo "🎉 Neo4j database initialization complete!"
echo "🌐 Neo4j Browser: http://localhost:7474"
echo "🔗 Bolt connection: bolt://localhost:7687"
echo "👤 Username: neo4j"
echo "🔑 Password: cosmicexplorer"