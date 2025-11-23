// Sample Users and Content Seed Data
// Cosmic Explorer Platform - Neo4j

// Create sample users for different roles
CREATE 
  (admin:User {
    id: 'admin-001',
    email: 'admin@cosmicexplorer.com',
    username: 'cosmic_admin',
    role: 'admin',
    firstName: 'Sarah',
    lastName: 'Johnson',
    institution: 'Cosmic Explorer Platform',
    researchInterests: ['Platform Management', 'Data Quality', 'User Experience'],
    bio: 'Platform administrator and astronomy enthusiast',
    language: 'en',
    theme: 'dark',
    isActive: true,
    createdAt: datetime('2024-01-01T00:00:00Z'),
    lastLoginAt: datetime()
  }),
  (researcher:User {
    id: 'researcher-001',
    email: 'dr.martinez@university.edu',
    username: 'stellar_researcher',
    role: 'researcher',
    firstName: 'Carlos',
    lastName: 'Martinez',
    institution: 'University Observatory',
    researchInterests: ['Stellar Evolution', 'Exoplanets', 'Binary Stars'],
    bio: 'Astrophysicist specializing in stellar evolution and exoplanet detection',
    website: 'https://university.edu/~martinez',
    language: 'en',
    theme: 'dark',
    isActive: true,
    createdAt: datetime('2024-01-15T10:30:00Z'),
    lastLoginAt: datetime()
  }),
  (educator:User {
    id: 'educator-001',
    email: 'jane.smith@school.edu',
    username: 'astronomy_teacher',
    role: 'registered',
    firstName: 'Jane',
    lastName: 'Smith',
    institution: 'Lincoln High School',
    researchInterests: ['Astronomy Education', 'Solar System', 'Student Engagement'],
    bio: 'High school astronomy teacher passionate about inspiring the next generation',
    language: 'en',
    theme: 'light',
    isActive: true,
    createdAt: datetime('2024-02-01T14:20:00Z'),
    lastLoginAt: datetime()
  }),
  (student:User {
    id: 'student-001',
    email: 'alex.chen@student.edu',
    username: 'space_explorer',
    role: 'registered',
    firstName: 'Alex',
    lastName: 'Chen',
    institution: 'Metro University',
    researchInterests: ['Cosmology', 'Black Holes', 'Space Exploration'],
    bio: 'Physics student fascinated by the mysteries of the universe',
    language: 'en',
    theme: 'dark',
    isActive: true,
    createdAt: datetime('2024-02-10T09:15:00Z'),
    lastLoginAt: datetime()
  });

// Create sample observations
CREATE 
  (obs1:Observation {
    id: 'obs-001',
    timestamp: datetime('2024-02-15T20:30:00Z'),
    notes: 'Beautiful view of Mars during opposition. Clear atmospheric details visible.',
    tags: ['mars', 'opposition', 'atmospheric-features'],
    isPublic: true,
    viewState: {
      position: {rightAscension: 14.396, declination: -13.793, distance: 1.52},
      zoom: 5.0,
      orientation: {x: 0.0, y: 0.0, z: 0.0, w: 1.0}
    },
    annotations: [
      {text: 'Polar ice cap clearly visible', position: {x: 100, y: 150}},
      {text: 'Dust storm in southern hemisphere', position: {x: 200, y: 300}}
    ],
    createdAt: datetime('2024-02-15T20:35:00Z'),
    updatedAt: datetime('2024-02-15T20:35:00Z')
  }),
  (obs2:Observation {
    id: 'obs-002',
    timestamp: datetime('2024-02-20T22:00:00Z'),
    notes: 'Proxima Centauri observation for research project on red dwarf variability.',
    tags: ['proxima-centauri', 'red-dwarf', 'variability-study'],
    isPublic: false,
    viewState: {
      position: {rightAscension: 217.429, declination: -62.680, distance: 4.24},
      zoom: 10.0,
      orientation: {x: 0.1, y: 0.0, z: 0.0, w: 0.995}
    },
    annotations: [
      {text: 'Flare activity detected', position: {x: 150, y: 200}}
    ],
    createdAt: datetime('2024-02-20T22:05:00Z'),
    updatedAt: datetime('2024-02-20T22:05:00Z')
  });

// Create sample tours
CREATE 
  (tour1:Tour {
    id: 'tour-solar-system',
    title: 'Grand Tour of the Solar System',
    description: 'A comprehensive journey through our solar system, visiting all planets and major moons.',
    difficulty: 'beginner',
    estimatedDuration: 45,
    tags: ['solar-system', 'planets', 'educational'],
    isPublic: true,
    createdAt: datetime('2024-01-20T16:00:00Z'),
    updatedAt: datetime('2024-01-20T16:00:00Z')
  }),
  (tour2:Tour {
    id: 'tour-nearby-stars',
    title: 'Journey to the Nearest Stars',
    description: 'Explore our stellar neighborhood, including Alpha Centauri and other nearby star systems.',
    difficulty: 'intermediate',
    estimatedDuration: 30,
    tags: ['stars', 'stellar-neighborhood', 'interstellar'],
    isPublic: true,
    createdAt: datetime('2024-02-05T11:30:00Z'),
    updatedAt: datetime('2024-02-05T11:30:00Z')
  });

// Create tour waypoints
CREATE 
  (wp1:TourWaypoint {
    id: 'wp-sun',
    order: 1,
    duration: 180,
    description: 'Our journey begins at the Sun, the heart of our solar system.',
    viewState: {
      position: {rightAscension: 0.0, declination: 0.0, distance: 0.1},
      zoom: 2.0,
      orientation: {x: 0.0, y: 0.0, z: 0.0, w: 1.0}
    }
  }),
  (wp2:TourWaypoint {
    id: 'wp-earth',
    order: 4,
    duration: 300,
    description: 'Earth, our blue marble home, the only known planet with life.',
    viewState: {
      position: {rightAscension: 0.0, declination: 0.0, distance: 1.0},
      zoom: 3.0,
      orientation: {x: 0.0, y: 0.0, z: 0.0, w: 1.0}
    }
  }),
  (wp3:TourWaypoint {
    id: 'wp-mars',
    order: 5,
    duration: 240,
    description: 'Mars, the Red Planet, target of future human exploration.',
    viewState: {
      position: {rightAscension: 14.396, declination: -13.793, distance: 1.52},
      zoom: 4.0,
      orientation: {x: 0.0, y: 0.0, z: 0.0, w: 1.0}
    }
  });

// Create relationships between users and content
MATCH (researcher:User {username: 'stellar_researcher'}), (obs2:Observation {id: 'obs-002'})
CREATE (researcher)-[:CREATED {createdAt: datetime('2024-02-20T22:05:00Z')}]->(obs2);

MATCH (student:User {username: 'space_explorer'}), (obs1:Observation {id: 'obs-001'})
CREATE (student)-[:CREATED {createdAt: datetime('2024-02-15T20:35:00Z')}]->(obs1);

MATCH (educator:User {username: 'astronomy_teacher'}), (tour1:Tour {id: 'tour-solar-system'})
CREATE (educator)-[:CREATED {createdAt: datetime('2024-01-20T16:00:00Z')}]->(tour1);

MATCH (researcher:User {username: 'stellar_researcher'}), (tour2:Tour {id: 'tour-nearby-stars'})
CREATE (researcher)-[:CREATED {createdAt: datetime('2024-02-05T11:30:00Z')}]->(tour2);

// Link observations to celestial objects
MATCH (obs1:Observation {id: 'obs-001'}), (mars:CelestialObject {name: 'Mars'})
CREATE (obs1)-[:REFERENCES {
  referencedAt: datetime('2024-02-15T20:30:00Z'),
  contextType: 'primary'
}]->(mars);

MATCH (obs2:Observation {id: 'obs-002'}), (proxima:CelestialObject {name: 'Proxima Centauri'})
CREATE (obs2)-[:REFERENCES {
  referencedAt: datetime('2024-02-20T22:00:00Z'),
  contextType: 'primary'
}]->(proxima);

// Link tours to waypoints and objects
MATCH (tour1:Tour {id: 'tour-solar-system'}), (wp1:TourWaypoint {id: 'wp-sun'})
CREATE (tour1)-[:INCLUDES {order: 1, isOptional: false}]->(wp1);

MATCH (tour1:Tour {id: 'tour-solar-system'}), (wp2:TourWaypoint {id: 'wp-earth'})
CREATE (tour1)-[:INCLUDES {order: 4, isOptional: false}]->(wp2);

MATCH (tour1:Tour {id: 'tour-solar-system'}), (wp3:TourWaypoint {id: 'wp-mars'})
CREATE (tour1)-[:INCLUDES {order: 5, isOptional: false}]->(wp3);

// Link waypoints to celestial objects
MATCH (wp1:TourWaypoint {id: 'wp-sun'}), (sun:CelestialObject {name: 'Sun'})
CREATE (wp1)-[:REFERENCES {contextType: 'primary'}]->(sun);

MATCH (wp2:TourWaypoint {id: 'wp-earth'}), (earth:CelestialObject {name: 'Earth'})
CREATE (wp2)-[:REFERENCES {contextType: 'primary'}]->(earth);

MATCH (wp3:TourWaypoint {id: 'wp-mars'}), (mars:CelestialObject {name: 'Mars'})
CREATE (wp3)-[:REFERENCES {contextType: 'primary'}]->(mars);

// Create user observation relationships
MATCH (researcher:User {username: 'stellar_researcher'}), (proxima:CelestialObject {name: 'Proxima Centauri'})
CREATE (researcher)-[:OBSERVED {
  observationCount: 3,
  firstObserved: datetime('2024-01-10T21:00:00Z'),
  lastObserved: datetime('2024-02-20T22:00:00Z'),
  totalDuration: 7200
}]->(proxima);

MATCH (student:User {username: 'space_explorer'}), (mars:CelestialObject {name: 'Mars'})
CREATE (student)-[:OBSERVED {
  observationCount: 1,
  firstObserved: datetime('2024-02-15T20:30:00Z'),
  lastObserved: datetime('2024-02-15T20:30:00Z'),
  totalDuration: 1800
}]->(mars);