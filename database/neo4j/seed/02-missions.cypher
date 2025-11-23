// Space Missions Seed Data
// Cosmic Explorer Platform - Neo4j

// Create major space missions and exploration programs
CREATE 
  (hubble:Mission {
    id: 'hubble-space-telescope',
    name: 'Hubble Space Telescope',
    agency: 'NASA/ESA',
    launchDate: date('1990-04-24'),
    status: 'active',
    objectives: ['Deep space observation', 'Stellar photography', 'Cosmological research'],
    website: 'https://hubblesite.org'
  }),
  (voyager1:Mission {
    id: 'voyager-1',
    name: 'Voyager 1',
    agency: 'NASA',
    launchDate: date('1977-09-05'),
    status: 'active',
    objectives: ['Outer planet exploration', 'Interstellar space study'],
    website: 'https://voyager.jpl.nasa.gov'
  }),
  (voyager2:Mission {
    id: 'voyager-2',
    name: 'Voyager 2',
    agency: 'NASA',
    launchDate: date('1977-08-20'),
    status: 'active',
    objectives: ['Outer planet exploration', 'Neptune and Uranus study'],
    website: 'https://voyager.jpl.nasa.gov'
  }),
  (cassini:Mission {
    id: 'cassini-huygens',
    name: 'Cassini-Huygens',
    agency: 'NASA/ESA/ASI',
    launchDate: date('1997-10-15'),
    endDate: date('2017-09-15'),
    status: 'completed',
    objectives: ['Saturn system exploration', 'Titan surface study'],
    website: 'https://solarsystem.nasa.gov/cassini'
  }),
  (kepler:Mission {
    id: 'kepler-space-telescope',
    name: 'Kepler Space Telescope',
    agency: 'NASA',
    launchDate: date('2009-03-07'),
    endDate: date('2018-10-30'),
    status: 'completed',
    objectives: ['Exoplanet discovery', 'Habitable zone planets'],
    website: 'https://www.nasa.gov/kepler'
  }),
  (jwst:Mission {
    id: 'james-webb-space-telescope',
    name: 'James Webb Space Telescope',
    agency: 'NASA/ESA/CSA',
    launchDate: date('2021-12-25'),
    status: 'active',
    objectives: ['Infrared astronomy', 'Early universe observation', 'Exoplanet atmospheres'],
    website: 'https://webb.nasa.gov'
  }),
  (gaia_mission:Mission {
    id: 'gaia-mission',
    name: 'Gaia',
    agency: 'ESA',
    launchDate: date('2013-12-19'),
    status: 'active',
    objectives: ['Stellar astrometry', 'Milky Way mapping', 'Stellar parallax'],
    website: 'https://sci.esa.int/gaia'
  }),
  (new_horizons:Mission {
    id: 'new-horizons',
    name: 'New Horizons',
    agency: 'NASA',
    launchDate: date('2006-01-19'),
    status: 'active',
    objectives: ['Pluto exploration', 'Kuiper Belt objects'],
    website: 'https://www.nasa.gov/new-horizons'
  }),
  (parker_solar:Mission {
    id: 'parker-solar-probe',
    name: 'Parker Solar Probe',
    agency: 'NASA',
    launchDate: date('2018-08-12'),
    status: 'active',
    objectives: ['Solar corona study', 'Solar wind analysis'],
    website: 'https://parkersolarprobe.jhuapl.edu'
  }),
  (juno:Mission {
    id: 'juno',
    name: 'Juno',
    agency: 'NASA',
    launchDate: date('2011-08-05'),
    status: 'active',
    objectives: ['Jupiter atmosphere study', 'Magnetic field mapping'],
    website: 'https://www.nasa.gov/juno'
  });