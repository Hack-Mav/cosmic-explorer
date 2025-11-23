// Neo4j Graph Database Schema - Spatial Configuration
// Cosmic Explorer Platform

// ============================================================================
// SPATIAL COORDINATE SYSTEM SETUP
// ============================================================================

// Configure spatial reference systems for astronomical coordinates
// Neo4j supports multiple coordinate reference systems (CRS)

// ============================================================================
// COORDINATE REFERENCE SYSTEMS
// ============================================================================

// Cartesian 3D - For local space coordinates (Solar System)
// Used for: Planetary positions, spacecraft trajectories, local object relationships
// Units: Astronomical Units (AU) for distance, degrees for angles

// WGS84 3D - For Earth-based observations
// Used for: Observatory locations, Earth-based coordinate transformations
// Units: Degrees for latitude/longitude, meters for elevation

// ============================================================================
// SPATIAL FUNCTIONS AND PROCEDURES
// ============================================================================

// Create spatial points for celestial coordinates
// Function to convert Right Ascension, Declination, Distance to 3D Cartesian
// RA (hours) -> degrees: RA * 15
// Dec (degrees) -> radians: Dec * π/180
// Distance (light years, AU, parsecs)

// Example spatial point creation:
// point({x: distance * cos(dec_rad) * cos(ra_rad), 
//        y: distance * cos(dec_rad) * sin(ra_rad), 
//        z: distance * sin(dec_rad), 
//        crs: 'cartesian-3d'})

// ============================================================================
// SPATIAL UTILITY PROCEDURES
// ============================================================================

// Procedure to calculate distance between celestial objects
CALL apoc.custom.asFunction(
  'cosmic.distance',
  'RETURN point.distance($point1, $point2) AS distance',
  'read',
  [['point1', 'POINT'], ['point2', 'POINT']],
  'FLOAT',
  'Calculate 3D distance between two spatial points'
);

// Procedure to find objects within a radius
CALL apoc.custom.asProcedure(
  'cosmic.findNearby',
  'MATCH (obj:CelestialObject) 
   WHERE point.distance($center, obj.coordinates) <= $radius 
   RETURN obj, point.distance($center, obj.coordinates) AS distance 
   ORDER BY distance',
  'read',
  [['center', 'POINT'], ['radius', 'FLOAT']],
  [['obj', 'NODE'], ['distance', 'FLOAT']],
  'Find celestial objects within radius of a center point'
);

// Procedure to convert equatorial to cartesian coordinates
CALL apoc.custom.asFunction(
  'cosmic.equatorialToCartesian',
  'WITH $ra * 15 AS ra_deg, $dec AS dec_deg, $distance AS dist
   WITH radians(ra_deg) AS ra_rad, radians(dec_deg) AS dec_rad, dist
   RETURN point({
     x: dist * cos(dec_rad) * cos(ra_rad),
     y: dist * cos(dec_rad) * sin(ra_rad),
     z: dist * sin(dec_rad),
     crs: "cartesian-3d"
   }) AS coordinates',
  'read',
  [['ra', 'FLOAT'], ['dec', 'FLOAT'], ['distance', 'FLOAT']],
  'POINT',
  'Convert Right Ascension (hours), Declination (degrees), Distance to 3D Cartesian point'
);

// Procedure to calculate orbital position at given time
CALL apoc.custom.asFunction(
  'cosmic.orbitalPosition',
  'WITH $semiMajorAxis AS a, $eccentricity AS e, $meanAnomaly AS M
   WITH M + e * sin(M) + (e^2/2) * sin(2*M) AS E
   WITH sqrt((1-e)/(1+e)) * tan(E/2) AS f_half
   WITH 2 * atan(f_half) AS f
   WITH a * (1 - e^2) / (1 + e * cos(f)) AS r
   RETURN point({
     x: r * cos(f),
     y: r * sin(f),
     z: 0,
     crs: "cartesian-3d"
   }) AS position',
  'read',
  [['semiMajorAxis', 'FLOAT'], ['eccentricity', 'FLOAT'], ['meanAnomaly', 'FLOAT']],
  'POINT',
  'Calculate orbital position from Keplerian elements'
);

// ============================================================================
// SPATIAL INDEXING CONFIGURATION
// ============================================================================

// Create spatial index for efficient coordinate queries
// This is handled in the constraints file, but documented here for reference:
// CREATE INDEX celestial_coordinates IF NOT EXISTS
// FOR (obj:CelestialObject) ON (obj.coordinates);

// ============================================================================
// SPATIAL QUERY EXAMPLES
// ============================================================================

// Find all objects within 10 light years of a point
// MATCH (obj:CelestialObject)
// WHERE point.distance(
//   point({x: 0, y: 0, z: 0, crs: 'cartesian-3d'}), 
//   obj.coordinates
// ) <= 10
// RETURN obj.name, point.distance(
//   point({x: 0, y: 0, z: 0, crs: 'cartesian-3d'}), 
//   obj.coordinates
// ) AS distance
// ORDER BY distance;

// Find nearest neighbors to a celestial object
// MATCH (center:CelestialObject {name: 'Earth'})
// MATCH (nearby:CelestialObject)
// WHERE nearby <> center
// WITH center, nearby, point.distance(center.coordinates, nearby.coordinates) AS distance
// WHERE distance <= 50  // Within 50 light years
// RETURN nearby.name, nearby.type, distance
// ORDER BY distance
// LIMIT 10;

// Find objects in a specific region of space (box query)
// MATCH (obj:CelestialObject)
// WHERE obj.coordinates.x >= -100 AND obj.coordinates.x <= 100
//   AND obj.coordinates.y >= -100 AND obj.coordinates.y <= 100
//   AND obj.coordinates.z >= -100 AND obj.coordinates.z <= 100
// RETURN obj.name, obj.type, obj.coordinates;

// ============================================================================
// PERFORMANCE OPTIMIZATION NOTES
// ============================================================================

// 1. Spatial indexes are automatically used for point.distance() queries
// 2. For complex spatial queries, consider using APOC spatial procedures
// 3. Batch spatial calculations using apoc.periodic.iterate for large datasets
// 4. Use appropriate coordinate systems based on query scale:
//    - Cartesian-3D for local space (Solar System scale)
//    - Geographic for Earth-based coordinates
// 5. Consider data locality - group related objects in same graph partitions