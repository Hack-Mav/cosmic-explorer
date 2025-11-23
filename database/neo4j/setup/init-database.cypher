// Neo4j Database Initialization Script
// Cosmic Explorer Platform
// This script sets up the complete graph database schema

// ============================================================================
// INITIALIZATION SEQUENCE
// ============================================================================

// 1. Load constraints and indexes
:source schema/01-constraints.cypher

// 2. Set up spatial configuration
:source schema/04-spatial-setup.cypher

// 3. Load seed data
:source seed/01-chemical-elements.cypher
:source seed/02-missions.cypher
:source seed/03-solar-system.cypher
:source seed/04-nearby-stars.cypher
:source seed/05-sample-users.cypher

// ============================================================================
// VERIFICATION QUERIES
// ============================================================================

// Verify constraints are created
SHOW CONSTRAINTS;

// Verify indexes are created
SHOW INDEXES;

// Count nodes by type
MATCH (n) 
RETURN labels(n) AS nodeType, count(n) AS count 
ORDER BY count DESC;

// Count relationships by type
MATCH ()-[r]->() 
RETURN type(r) AS relationshipType, count(r) AS count 
ORDER BY count DESC;

// Verify spatial functionality
MATCH (earth:CelestialObject {name: 'Earth'})
CALL cosmic.findNearby(earth.coordinates, 2.0) YIELD obj, distance
RETURN obj.name, distance
LIMIT 5;

// ============================================================================
// SAMPLE QUERIES FOR TESTING
// ============================================================================

// Find all planets in the Solar System
MATCH (sun:CelestialObject {name: 'Sun'})<-[:ORBITS]-(planet:CelestialObject {type: 'planet'})
RETURN planet.name, planet.mass, planet.radius
ORDER BY planet.name;

// Find all moons of Jupiter
MATCH (jupiter:CelestialObject {name: 'Jupiter'})<-[:ORBITS]-(moon:CelestialObject {type: 'moon'})
RETURN moon.name, moon.radius
ORDER BY moon.radius DESC;

// Find chemical composition of Earth
MATCH (earth:CelestialObject {name: 'Earth'})-[:COMPOSED_OF]->(element:ChemicalElement)
RETURN element.name, element.symbol
ORDER BY element.name;

// Find all objects discovered by Hubble Space Telescope
MATCH (hubble:Mission {name: 'Hubble Space Telescope'})<-[:DISCOVERED_BY]-(obj:CelestialObject)
RETURN obj.name, obj.type, obj.discoveryDate
ORDER BY obj.discoveryDate;

// ============================================================================
// PERFORMANCE MONITORING
// ============================================================================

// Monitor query performance
CALL apoc.monitor.kernel() YIELD data
RETURN data.DatabaseName, data.StoreSize, data.NumberOfNodeIdsInUse, data.NumberOfRelationshipIdsInUse;

// Check memory usage
CALL dbms.queryJmx('java.lang:type=Memory') YIELD attributes
RETURN attributes.HeapMemoryUsage, attributes.NonHeapMemoryUsage;

// ============================================================================
// CLEANUP PROCEDURES (for development/testing)
// ============================================================================

// Procedure to reset database (USE WITH CAUTION)
// MATCH (n) DETACH DELETE n;
// DROP CONSTRAINT celestial_object_id IF EXISTS;
// DROP CONSTRAINT user_id IF EXISTS;
// DROP INDEX celestial_coordinates IF EXISTS;