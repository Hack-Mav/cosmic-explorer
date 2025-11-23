// Solar System Objects Seed Data
// Cosmic Explorer Platform - Neo4j

// Create the Sun
CREATE (sun:CelestialObject {
  id: 'sun',
  name: 'Sun',
  alternativeNames: ['Sol'],
  type: 'star',
  classification: 'G-type main-sequence star',
  coordinates: point({x: 0, y: 0, z: 0, crs: 'cartesian-3d'}),
  rightAscension: 0.0,
  declination: 0.0,
  distance: 0.0000158,
  mass: 1.989e30,
  radius: 696340.0,
  density: 1408.0,
  gravity: 274.0,
  temperature: 5778.0,
  luminosity: 3.828e26,
  rotationPeriod: 609.12,
  spectralClass: 'G2V',
  discoveredBy: 'Ancient',
  discoveryDate: date('1970-01-01'),
  relatedMissions: ['Parker Solar Probe', 'SOHO', 'SDO'],
  thumbnailUrl: 'https://example.com/images/sun.jpg',
  textureUrls: ['https://example.com/textures/sun_surface.jpg'],
  color: '#FDB813',
  brightness: 1.0,
  lastUpdated: datetime()
});

// Create planets
CREATE 
  (mercury:CelestialObject {
    id: 'mercury',
    name: 'Mercury',
    alternativeNames: [],
    type: 'planet',
    classification: 'Terrestrial planet',
    coordinates: point({x: 0.39, y: 0, z: 0, crs: 'cartesian-3d'}),
    rightAscension: 0.0,
    declination: 0.0,
    distance: 0.39,
    mass: 3.301e23,
    radius: 2439.7,
    density: 5427.0,
    gravity: 3.7,
    temperature: 440.0,
    rotationPeriod: 1407.6,
    discoveredBy: 'Ancient',
    discoveryDate: date('1970-01-01'),
    relatedMissions: ['MESSENGER', 'BepiColombo'],
    thumbnailUrl: 'https://example.com/images/mercury.jpg',
    textureUrls: ['https://example.com/textures/mercury.jpg'],
    color: '#8C7853',
    brightness: 0.8,
    lastUpdated: datetime()
  }),
  (venus:CelestialObject {
    id: 'venus',
    name: 'Venus',
    alternativeNames: ['Morning Star', 'Evening Star'],
    type: 'planet',
    classification: 'Terrestrial planet',
    coordinates: point({x: 0.72, y: 0, z: 0, crs: 'cartesian-3d'}),
    rightAscension: 0.0,
    declination: 0.0,
    distance: 0.72,
    mass: 4.867e24,
    radius: 6051.8,
    density: 5243.0,
    gravity: 8.87,
    temperature: 737.0,
    rotationPeriod: -5832.5,
    discoveredBy: 'Ancient',
    discoveryDate: date('1970-01-01'),
    relatedMissions: ['Magellan', 'Venus Express', 'Akatsuki'],
    thumbnailUrl: 'https://example.com/images/venus.jpg',
    textureUrls: ['https://example.com/textures/venus.jpg'],
    color: '#FFC649',
    brightness: 0.9,
    lastUpdated: datetime()
  }),
  (earth:CelestialObject {
    id: 'earth',
    name: 'Earth',
    alternativeNames: ['Terra', 'Blue Planet'],
    type: 'planet',
    classification: 'Terrestrial planet',
    coordinates: point({x: 1.0, y: 0, z: 0, crs: 'cartesian-3d'}),
    rightAscension: 0.0,
    declination: 0.0,
    distance: 1.0,
    mass: 5.972e24,
    radius: 6371.0,
    density: 5514.0,
    gravity: 9.81,
    temperature: 288.0,
    rotationPeriod: 23.93,
    discoveredBy: 'Ancient',
    discoveryDate: date('1970-01-01'),
    relatedMissions: ['ISS', 'Landsat', 'Terra'],
    thumbnailUrl: 'https://example.com/images/earth.jpg',
    textureUrls: ['https://example.com/textures/earth_day.jpg', 'https://example.com/textures/earth_night.jpg'],
    color: '#6B93D6',
    brightness: 1.0,
    lastUpdated: datetime()
  }),
  (mars:CelestialObject {
    id: 'mars',
    name: 'Mars',
    alternativeNames: ['Red Planet'],
    type: 'planet',
    classification: 'Terrestrial planet',
    coordinates: point({x: 1.52, y: 0, z: 0, crs: 'cartesian-3d'}),
    rightAscension: 0.0,
    declination: 0.0,
    distance: 1.52,
    mass: 6.39e23,
    radius: 3389.5,
    density: 3933.0,
    gravity: 3.71,
    temperature: 210.0,
    rotationPeriod: 24.62,
    discoveredBy: 'Ancient',
    discoveryDate: date('1970-01-01'),
    relatedMissions: ['Perseverance', 'Curiosity', 'InSight', 'Mars Express'],
    thumbnailUrl: 'https://example.com/images/mars.jpg',
    textureUrls: ['https://example.com/textures/mars.jpg'],
    color: '#CD5C5C',
    brightness: 0.7,
    lastUpdated: datetime()
  });

// Create Earth's Moon
CREATE (moon:CelestialObject {
  id: 'moon',
  name: 'Moon',
  alternativeNames: ['Luna'],
  type: 'moon',
  classification: 'Natural satellite',
  coordinates: point({x: 1.0026, y: 0, z: 0, crs: 'cartesian-3d'}),
  rightAscension: 0.0,
  declination: 0.0,
  distance: 1.0026,
  mass: 7.342e22,
  radius: 1737.4,
  density: 3344.0,
  gravity: 1.62,
  temperature: 220.0,
  rotationPeriod: 655.7,
  discoveredBy: 'Ancient',
  discoveryDate: date('1970-01-01'),
  relatedMissions: ['Apollo', 'Chang\'e', 'LRO'],
  thumbnailUrl: 'https://example.com/images/moon.jpg',
  textureUrls: ['https://example.com/textures/moon.jpg'],
  color: '#C0C0C0',
  brightness: 0.6,
  lastUpdated: datetime()
});

// Create orbital relationships
MATCH (mercury:CelestialObject {name: 'Mercury'}), (sun:CelestialObject {name: 'Sun'})
CREATE (mercury)-[:ORBITS {
  semiMajorAxis: 0.387,
  eccentricity: 0.206,
  inclination: 7.005,
  orbitalPeriod: 87.97,
  lastUpdated: datetime()
}]->(sun);

MATCH (venus:CelestialObject {name: 'Venus'}), (sun:CelestialObject {name: 'Sun'})
CREATE (venus)-[:ORBITS {
  semiMajorAxis: 0.723,
  eccentricity: 0.007,
  inclination: 3.395,
  orbitalPeriod: 224.70,
  lastUpdated: datetime()
}]->(sun);

MATCH (earth:CelestialObject {name: 'Earth'}), (sun:CelestialObject {name: 'Sun'})
CREATE (earth)-[:ORBITS {
  semiMajorAxis: 1.000,
  eccentricity: 0.017,
  inclination: 0.000,
  orbitalPeriod: 365.26,
  lastUpdated: datetime()
}]->(sun);

MATCH (mars:CelestialObject {name: 'Mars'}), (sun:CelestialObject {name: 'Sun'})
CREATE (mars)-[:ORBITS {
  semiMajorAxis: 1.524,
  eccentricity: 0.094,
  inclination: 1.850,
  orbitalPeriod: 686.98,
  lastUpdated: datetime()
}]->(sun);

MATCH (moon:CelestialObject {name: 'Moon'}), (earth:CelestialObject {name: 'Earth'})
CREATE (moon)-[:ORBITS {
  semiMajorAxis: 0.00257,
  eccentricity: 0.055,
  inclination: 5.145,
  orbitalPeriod: 27.32,
  lastUpdated: datetime()
}]->(earth);