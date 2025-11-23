// Nearby Stars Seed Data
// Cosmic Explorer Platform - Neo4j

// Create nearby star systems
CREATE 
  (proxima:CelestialObject {
    id: 'proxima-centauri',
    name: 'Proxima Centauri',
    alternativeNames: ['Alpha Centauri C'],
    type: 'star',
    classification: 'Red dwarf',
    coordinates: point({x: -1.295, y: -2.947, z: -0.240, crs: 'cartesian-3d'}),
    rightAscension: 217.429,
    declination: -62.680,
    distance: 4.24,
    mass: 2.446e29,
    radius: 107280.0,
    density: 33000.0,
    gravity: 17.0,
    temperature: 3042.0,
    luminosity: 6.094e23,
    rotationPeriod: 2208.0,
    spectralClass: 'M5.5Ve',
    discoveredBy: 'Robert Innes',
    discoveryDate: date('1915-10-01'),
    relatedMissions: ['Breakthrough Starshot'],
    thumbnailUrl: 'https://example.com/images/proxima-centauri.jpg',
    textureUrls: ['https://example.com/textures/red-dwarf.jpg'],
    color: '#FF6B47',
    brightness: 0.3,
    lastUpdated: datetime()
  }),
  (alpha_cen_a:CelestialObject {
    id: 'alpha-centauri-a',
    name: 'Alpha Centauri A',
    alternativeNames: ['Rigil Kentaurus'],
    type: 'star',
    classification: 'G-type main-sequence',
    coordinates: point({x: -1.338, y: -3.006, z: -0.245, crs: 'cartesian-3d'}),
    rightAscension: 219.902,
    declination: -60.834,
    distance: 4.37,
    mass: 2.196e30,
    radius: 854045.0,
    density: 1522.0,
    gravity: 22.7,
    temperature: 5790.0,
    luminosity: 5.88e26,
    rotationPeriod: 528.0,
    spectralClass: 'G2V',
    discoveredBy: 'Ancient',
    discoveryDate: date('1970-01-01'),
    relatedMissions: ['Breakthrough Starshot'],
    thumbnailUrl: 'https://example.com/images/alpha-centauri-a.jpg',
    textureUrls: ['https://example.com/textures/g-type-star.jpg'],
    color: '#FFF8DC',
    brightness: 0.9,
    lastUpdated: datetime()
  }),
  (alpha_cen_b:CelestialObject {
    id: 'alpha-centauri-b',
    name: 'Alpha Centauri B',
    alternativeNames: ['Toliman'],
    type: 'star',
    classification: 'K-type main-sequence',
    coordinates: point({x: -1.338, y: -3.006, z: -0.245, crs: 'cartesian-3d'}),
    rightAscension: 219.902,
    declination: -60.834,
    distance: 4.37,
    mass: 1.804e30,
    radius: 602760.0,
    density: 1814.0,
    gravity: 27.9,
    temperature: 5260.0,
    luminosity: 1.711e26,
    rotationPeriod: 960.0,
    spectralClass: 'K1V',
    discoveredBy: 'Ancient',
    discoveryDate: date('1970-01-01'),
    relatedMissions: ['Breakthrough Starshot'],
    thumbnailUrl: 'https://example.com/images/alpha-centauri-b.jpg',
    textureUrls: ['https://example.com/textures/k-type-star.jpg'],
    color: '#FFE4B5',
    brightness: 0.7,
    lastUpdated: datetime()
  }),
  (barnards:CelestialObject {
    id: 'barnards-star',
    name: 'Barnard\'s Star',
    alternativeNames: ['BD+04°3561a'],
    type: 'star',
    classification: 'Red dwarf',
    coordinates: point({x: 1.66, y: 4.83, z: 2.31, crs: 'cartesian-3d'}),
    rightAscension: 269.452,
    declination: 4.693,
    distance: 5.96,
    mass: 2.99e29,
    radius: 136200.0,
    density: 23500.0,
    gravity: 20.0,
    temperature: 3134.0,
    luminosity: 1.38e24,
    rotationPeriod: 3120.0,
    spectralClass: 'M4.0Ve',
    discoveredBy: 'Edward Emerson Barnard',
    discoveryDate: date('1916-01-01'),
    relatedMissions: [],
    thumbnailUrl: 'https://example.com/images/barnards-star.jpg',
    textureUrls: ['https://example.com/textures/red-dwarf.jpg'],
    color: '#FF4500',
    brightness: 0.2,
    lastUpdated: datetime()
  }),
  (sirius_a:CelestialObject {
    id: 'sirius-a',
    name: 'Sirius A',
    alternativeNames: ['Alpha Canis Majoris A', 'Dog Star'],
    type: 'star',
    classification: 'A-type main-sequence',
    coordinates: point({x: -2.64, y: -7.27, z: -1.36, crs: 'cartesian-3d'}),
    rightAscension: 101.287,
    declination: -16.716,
    distance: 8.66,
    mass: 4.18e30,
    radius: 1190000.0,
    density: 1056.0,
    gravity: 27.3,
    temperature: 9940.0,
    luminosity: 9.78e27,
    rotationPeriod: 384.0,
    spectralClass: 'A1V',
    discoveredBy: 'Ancient',
    discoveryDate: date('1970-01-01'),
    relatedMissions: ['Hipparcos', 'Gaia'],
    thumbnailUrl: 'https://example.com/images/sirius-a.jpg',
    textureUrls: ['https://example.com/textures/a-type-star.jpg'],
    color: '#9BB0FF',
    brightness: 1.2,
    lastUpdated: datetime()
  });

// Create binary star relationships
MATCH (proxima:CelestialObject {name: 'Proxima Centauri'}), (alpha_a:CelestialObject {name: 'Alpha Centauri A'})
CREATE (proxima)-[:GRAVITATIONALLY_BOUND {
  bindingEnergy: 1.2e35,
  escapeVelocity: 0.5
}]->(alpha_a);

MATCH (alpha_a:CelestialObject {name: 'Alpha Centauri A'}), (alpha_b:CelestialObject {name: 'Alpha Centauri B'})
CREATE (alpha_a)-[:ORBITS {
  semiMajorAxis: 23.4,
  eccentricity: 0.52,
  inclination: 79.2,
  orbitalPeriod: 29220.0,
  lastUpdated: datetime()
}]->(alpha_b);

// Create discovery relationships
MATCH (proxima:CelestialObject {name: 'Proxima Centauri'}), (gaia:Mission {name: 'Gaia'})
CREATE (proxima)-[:STUDIED_BY {
  studyPeriod: 'ongoing',
  dataCollected: ['astrometry', 'photometry', 'radial velocity'],
  publicationCount: 15
}]->(gaia);

MATCH (sirius:CelestialObject {name: 'Sirius A'}), (gaia:Mission {name: 'Gaia'})
CREATE (sirius)-[:STUDIED_BY {
  studyPeriod: 'ongoing',
  dataCollected: ['astrometry', 'photometry', 'parallax'],
  publicationCount: 25
}]->(gaia);