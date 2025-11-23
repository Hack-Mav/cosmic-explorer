// Neo4j Graph Database Schema - Constraints and Indexes
// Cosmic Explorer Platform

// ============================================================================
// UNIQUE CONSTRAINTS
// ============================================================================

// Celestial Objects
CREATE CONSTRAINT celestial_object_id IF NOT EXISTS
FOR (obj:CelestialObject) REQUIRE obj.id IS UNIQUE;

CREATE CONSTRAINT celestial_object_name IF NOT EXISTS
FOR (obj:CelestialObject) REQUIRE obj.name IS UNIQUE;

// Users
CREATE CONSTRAINT user_id IF NOT EXISTS
FOR (user:User) REQUIRE user.id IS UNIQUE;

CREATE CONSTRAINT user_email IF NOT EXISTS
FOR (user:User) REQUIRE user.email IS UNIQUE;

CREATE CONSTRAINT user_username IF NOT EXISTS
FOR (user:User) REQUIRE user.username IS UNIQUE;

// Observations
CREATE CONSTRAINT observation_id IF NOT EXISTS
FOR (obs:Observation) REQUIRE obs.id IS UNIQUE;

// Tours
CREATE CONSTRAINT tour_id IF NOT EXISTS
FOR (tour:Tour) REQUIRE tour.id IS UNIQUE;

// Missions
CREATE CONSTRAINT mission_id IF NOT EXISTS
FOR (mission:Mission) REQUIRE mission.id IS UNIQUE;

// Chemical Elements
CREATE CONSTRAINT element_symbol IF NOT EXISTS
FOR (element:ChemicalElement) REQUIRE element.symbol IS UNIQUE;

// ============================================================================
// SPATIAL INDEXES
// ============================================================================

// Spatial index for celestial object coordinates
CREATE INDEX celestial_coordinates IF NOT EXISTS
FOR (obj:CelestialObject) ON (obj.coordinates);

// ============================================================================
// PROPERTY INDEXES
// ============================================================================

// Celestial Object indexes
CREATE INDEX celestial_type IF NOT EXISTS
FOR (obj:CelestialObject) ON (obj.type);

CREATE INDEX celestial_classification IF NOT EXISTS
FOR (obj:CelestialObject) ON (obj.classification);

CREATE INDEX celestial_mass IF NOT EXISTS
FOR (obj:CelestialObject) ON (obj.mass);

CREATE INDEX celestial_distance IF NOT EXISTS
FOR (obj:CelestialObject) ON (obj.distance);

CREATE INDEX celestial_discovery_date IF NOT EXISTS
FOR (obj:CelestialObject) ON (obj.discoveryDate);

// User indexes
CREATE INDEX user_role IF NOT EXISTS
FOR (user:User) ON (user.role);

CREATE INDEX user_created_at IF NOT EXISTS
FOR (user:User) ON (user.createdAt);

CREATE INDEX user_last_login IF NOT EXISTS
FOR (user:User) ON (user.lastLoginAt);

// Observation indexes
CREATE INDEX observation_timestamp IF NOT EXISTS
FOR (obs:Observation) ON (obs.timestamp);

CREATE INDEX observation_created_at IF NOT EXISTS
FOR (obs:Observation) ON (obs.createdAt);

CREATE INDEX observation_is_public IF NOT EXISTS
FOR (obs:Observation) ON (obs.isPublic);

// Tour indexes
CREATE INDEX tour_difficulty IF NOT EXISTS
FOR (tour:Tour) ON (tour.difficulty);

CREATE INDEX tour_is_public IF NOT EXISTS
FOR (tour:Tour) ON (tour.isPublic);

CREATE INDEX tour_created_at IF NOT EXISTS
FOR (tour:Tour) ON (tour.createdAt);

// ============================================================================
// FULL-TEXT SEARCH INDEXES
// ============================================================================

// Full-text search for celestial objects
CREATE FULLTEXT INDEX celestial_search IF NOT EXISTS
FOR (obj:CelestialObject) ON EACH [obj.name, obj.alternativeNames, obj.classification];

// Full-text search for tours
CREATE FULLTEXT INDEX tour_search IF NOT EXISTS
FOR (tour:Tour) ON EACH [tour.title, tour.description, tour.tags];

// Full-text search for observations
CREATE FULLTEXT INDEX observation_search IF NOT EXISTS
FOR (obs:Observation) ON EACH [obs.notes, obs.tags];