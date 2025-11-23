// Neo4j Graph Database Schema - Relationship Types
// Cosmic Explorer Platform

// ============================================================================
// RELATIONSHIP TYPE DEFINITIONS
// ============================================================================

// SPATIAL AND ORBITAL RELATIONSHIPS
// ============================================================================

// ORBITS - Celestial object orbits another
// Properties:
//   - semiMajorAxis: float (orbital semi-major axis in AU)
//   - eccentricity: float (orbital eccentricity)
//   - inclination: float (orbital inclination in degrees)
//   - orbitalPeriod: float (orbital period in days)
//   - periapsis: float (closest approach in AU)
//   - apoapsis: float (farthest distance in AU)
//   - lastUpdated: datetime
// Usage: (moon:CelestialObject)-[:ORBITS]->(planet:CelestialObject)

// NEAR - Spatial proximity relationship
// Properties:
//   - distance: float (distance in light years)
//   - relativeVelocity: float (relative velocity in km/s)
//   - lastCalculated: datetime
// Usage: (star1:CelestialObject)-[:NEAR {distance: 4.37}]->(star2:CelestialObject)

// CONTAINS - Hierarchical containment
// Properties:
//   - containerType: string (galaxy, system, cluster)
//   - memberCount: int (number of contained objects)
// Usage: (galaxy:CelestialObject)-[:CONTAINS]->(star:CelestialObject)

// GRAVITATIONALLY_BOUND - Objects in gravitational relationship
// Properties:
//   - bindingEnergy: float (gravitational binding energy)
//   - escapeVelocity: float (escape velocity in km/s)
// Usage: (planet:CelestialObject)-[:GRAVITATIONALLY_BOUND]->(star:CelestialObject)

// USER INTERACTION RELATIONSHIPS
// ============================================================================

// OBSERVED - User observed a celestial object
// Properties:
//   - observationCount: int (number of observations)
//   - firstObserved: datetime
//   - lastObserved: datetime
//   - totalDuration: int (total observation time in seconds)
// Usage: (user:User)-[:OBSERVED]->(object:CelestialObject)

// CREATED - User created content
// Properties:
//   - createdAt: datetime
// Usage: (user:User)-[:CREATED]->(tour:Tour)
// Usage: (user:User)-[:CREATED]->(observation:Observation)

// SAVED - User saved an observation
// Properties:
//   - savedAt: datetime
//   - isFavorite: boolean
// Usage: (user:User)-[:SAVED]->(observation:Observation)

// FOLLOWS - User follows another user
// Properties:
//   - followedAt: datetime
//   - notificationsEnabled: boolean
// Usage: (user1:User)-[:FOLLOWS]->(user2:User)

// CONTENT AND TOUR RELATIONSHIPS
// ============================================================================

// INCLUDES - Tour includes celestial objects or waypoints
// Properties:
//   - order: int (sequence in tour)
//   - duration: int (time at waypoint in seconds)
//   - isOptional: boolean
// Usage: (tour:Tour)-[:INCLUDES]->(object:CelestialObject)
// Usage: (tour:Tour)-[:INCLUDES]->(waypoint:TourWaypoint)

// NEXT - Sequential relationship between waypoints
// Properties:
//   - transitionType: string (direct, animated, teleport)
//   - transitionDuration: int (transition time in seconds)
// Usage: (waypoint1:TourWaypoint)-[:NEXT]->(waypoint2:TourWaypoint)

// REFERENCES - Observation references celestial object
// Properties:
//   - referencedAt: datetime
//   - contextType: string (primary, secondary, background)
// Usage: (observation:Observation)-[:REFERENCES]->(object:CelestialObject)

// DISCOVERY AND MISSION RELATIONSHIPS
// ============================================================================

// DISCOVERED_BY - Object discovered by mission or person
// Properties:
//   - discoveryDate: date
//   - discoveryMethod: string (telescope, spacecraft, calculation)
//   - confidence: float (discovery confidence 0-1)
// Usage: (object:CelestialObject)-[:DISCOVERED_BY]->(mission:Mission)

// STUDIED_BY - Object studied by mission
// Properties:
//   - studyPeriod: daterange (study duration)
//   - dataCollected: string[] (types of data collected)
//   - publicationCount: int (number of publications)
// Usage: (object:CelestialObject)-[:STUDIED_BY]->(mission:Mission)

// LAUNCHED_BY - Mission launched by agency
// Properties:
//   - launchDate: date
//   - launchSite: string
//   - budget: float (mission budget)
// Usage: (mission:Mission)-[:LAUNCHED_BY]->(agency:Organization)

// CHEMICAL COMPOSITION RELATIONSHIPS
// ============================================================================

// COMPOSED_OF - Object contains chemical element
// Properties:
//   - percentage: float (percentage composition)
//   - phase: string (solid, liquid, gas, plasma)
//   - location: string (core, mantle, atmosphere, surface)
//   - detectionMethod: string (spectroscopy, direct sampling)
// Usage: (object:CelestialObject)-[:COMPOSED_OF]->(element:ChemicalElement)

// DATA SOURCE RELATIONSHIPS
// ============================================================================

// SOURCED_FROM - Data comes from external source
// Properties:
//   - lastSync: datetime
//   - dataQuality: float (quality score 0-1)
//   - syncStatus: string (success, failed, partial)
// Usage: (object:CelestialObject)-[:SOURCED_FROM]->(source:DataSource)

// PROVIDES_DATA - Data source provides information
// Properties:
//   - dataTypes: string[] (position, physical, chemical)
//   - updateFrequency: string (real-time, daily, weekly)
//   - reliability: float (reliability score 0-1)
// Usage: (source:DataSource)-[:PROVIDES_DATA]->(object:CelestialObject)

// ============================================================================
// SAMPLE RELATIONSHIP CREATION PATTERNS
// ============================================================================

// Example orbital relationship:
// MATCH (moon:CelestialObject {name: 'Moon'}), (earth:CelestialObject {name: 'Earth'})
// CREATE (moon)-[:ORBITS {
//   semiMajorAxis: 0.00257,
//   eccentricity: 0.0549,
//   inclination: 5.145,
//   orbitalPeriod: 27.322,
//   lastUpdated: datetime()
// }]->(earth)

// Example user observation:
// MATCH (user:User {id: 'user123'}), (mars:CelestialObject {name: 'Mars'})
// CREATE (user)-[:OBSERVED {
//   observationCount: 5,
//   firstObserved: datetime('2024-01-15T20:30:00Z'),
//   lastObserved: datetime('2024-01-20T21:15:00Z'),
//   totalDuration: 3600
// }]->(mars)

// Example tour inclusion:
// MATCH (tour:Tour {id: 'solar-system-tour'}), (jupiter:CelestialObject {name: 'Jupiter'})
// CREATE (tour)-[:INCLUDES {
//   order: 5,
//   duration: 300,
//   isOptional: false
// }]->(jupiter)

// Example chemical composition:
// MATCH (earth:CelestialObject {name: 'Earth'}), (oxygen:ChemicalElement {symbol: 'O'})
// CREATE (earth)-[:COMPOSED_OF {
//   percentage: 46.6,
//   phase: 'solid',
//   location: 'crust',
//   detectionMethod: 'direct sampling'
// }]->(oxygen)