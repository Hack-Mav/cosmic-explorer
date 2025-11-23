// Neo4j Graph Database Schema - Node Labels and Properties
// Cosmic Explorer Platform

// ============================================================================
// NODE LABEL DEFINITIONS
// ============================================================================

// CelestialObject Node
// Represents any astronomical body (planets, stars, galaxies, etc.)
// Properties:
//   - id: string (unique identifier)
//   - name: string (primary name)
//   - alternativeNames: string[] (other known names)
//   - type: string (planet, star, galaxy, nebula, comet, asteroid, black_hole, quasar, moon, dwarf_planet)
//   - classification: string (detailed classification)
//   - coordinates: point (spatial coordinates in 3D space)
//   - rightAscension: float (RA in degrees)
//   - declination: float (Dec in degrees)
//   - distance: float (distance in light years)
//   - mass: float (mass in kg)
//   - radius: float (radius in km)
//   - density: float (density in kg/m³)
//   - gravity: float (surface gravity in m/s²)
//   - temperature: float (temperature in Kelvin)
//   - luminosity: float (luminosity in watts)
//   - rotationPeriod: float (rotation period in hours)
//   - spectralClass: string (stellar classification)
//   - discoveredBy: string (discoverer name)
//   - discoveryDate: date (discovery date)
//   - relatedMissions: string[] (space missions)
//   - thumbnailUrl: string (image URL)
//   - modelUrl: string (3D model URL)
//   - textureUrls: string[] (texture image URLs)
//   - color: string (display color)
//   - brightness: float (visual brightness)
//   - lastUpdated: datetime (last data update)

// User Node
// Represents platform users with different roles
// Properties:
//   - id: string (unique identifier)
//   - email: string (unique email address)
//   - username: string (unique username)
//   - role: string (guest, registered, researcher, admin)
//   - firstName: string (first name)
//   - lastName: string (last name)
//   - institution: string (affiliated institution)
//   - researchInterests: string[] (research areas)
//   - bio: string (user biography)
//   - website: string (personal website)
//   - language: string (preferred language)
//   - theme: string (UI theme preference)
//   - isActive: boolean (account status)
//   - createdAt: datetime (account creation)
//   - lastLoginAt: datetime (last login time)

// Observation Node
// Represents saved user observations of celestial objects
// Properties:
//   - id: string (unique identifier)
//   - timestamp: datetime (observation time)
//   - notes: string (user notes)
//   - tags: string[] (user tags)
//   - isPublic: boolean (public visibility)
//   - viewState: map (camera position and orientation)
//   - annotations: map[] (visual annotations)
//   - createdAt: datetime (creation time)
//   - updatedAt: datetime (last update)

// Tour Node
// Represents guided exploration tours
// Properties:
//   - id: string (unique identifier)
//   - title: string (tour title)
//   - description: string (tour description)
//   - difficulty: string (beginner, intermediate, advanced)
//   - estimatedDuration: int (duration in minutes)
//   - tags: string[] (tour tags)
//   - isPublic: boolean (public visibility)
//   - createdAt: datetime (creation time)
//   - updatedAt: datetime (last update)

// TourWaypoint Node
// Represents individual stops in a tour
// Properties:
//   - id: string (unique identifier)
//   - order: int (waypoint sequence)
//   - duration: int (time at waypoint in seconds)
//   - description: string (waypoint description)
//   - viewState: map (camera position and orientation)

// Mission Node
// Represents space missions and exploration programs
// Properties:
//   - id: string (unique identifier)
//   - name: string (mission name)
//   - agency: string (space agency)
//   - launchDate: date (launch date)
//   - endDate: date (mission end date)
//   - status: string (active, completed, failed)
//   - objectives: string[] (mission objectives)
//   - website: string (mission website)

// ChemicalElement Node
// Represents chemical elements found in celestial objects
// Properties:
//   - symbol: string (chemical symbol)
//   - name: string (element name)
//   - atomicNumber: int (atomic number)
//   - atomicMass: float (atomic mass)

// DataSource Node
// Represents external data sources and APIs
// Properties:
//   - id: string (unique identifier)
//   - name: string (source name)
//   - url: string (API endpoint)
//   - type: string (nasa, esa, mpc, gaia)
//   - isActive: boolean (source status)
//   - lastSync: datetime (last synchronization)
//   - syncInterval: int (sync frequency in minutes)

// ============================================================================
// SAMPLE NODE CREATION PATTERNS
// ============================================================================

// Example CelestialObject creation:
// CREATE (obj:CelestialObject {
//   id: 'earth',
//   name: 'Earth',
//   alternativeNames: ['Terra', 'Blue Planet'],
//   type: 'planet',
//   classification: 'Terrestrial Planet',
//   coordinates: point({x: 0, y: 0, z: 0, crs: 'cartesian-3d'}),
//   rightAscension: 0.0,
//   declination: 0.0,
//   distance: 0.0,
//   mass: 5.972e24,
//   radius: 6371.0,
//   density: 5514.0,
//   gravity: 9.81,
//   temperature: 288.0,
//   discoveryDate: date('1970-01-01'),
//   lastUpdated: datetime()
// })

// Example User creation:
// CREATE (user:User {
//   id: 'user123',
//   email: 'astronomer@example.com',
//   username: 'stargazer',
//   role: 'researcher',
//   firstName: 'Jane',
//   lastName: 'Doe',
//   language: 'en',
//   theme: 'dark',
//   isActive: true,
//   createdAt: datetime(),
//   lastLoginAt: datetime()
// })