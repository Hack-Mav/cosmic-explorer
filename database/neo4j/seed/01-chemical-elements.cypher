// Chemical Elements Seed Data
// Cosmic Explorer Platform - Neo4j

// Create chemical elements commonly found in celestial objects
CREATE 
  (h:ChemicalElement {symbol: 'H', name: 'Hydrogen', atomicNumber: 1, atomicMass: 1.008}),
  (he:ChemicalElement {symbol: 'He', name: 'Helium', atomicNumber: 2, atomicMass: 4.003}),
  (li:ChemicalElement {symbol: 'Li', name: 'Lithium', atomicNumber: 3, atomicMass: 6.941}),
  (c:ChemicalElement {symbol: 'C', name: 'Carbon', atomicNumber: 6, atomicMass: 12.011}),
  (n:ChemicalElement {symbol: 'N', name: 'Nitrogen', atomicNumber: 7, atomicMass: 14.007}),
  (o:ChemicalElement {symbol: 'O', name: 'Oxygen', atomicNumber: 8, atomicMass: 15.999}),
  (ne:ChemicalElement {symbol: 'Ne', name: 'Neon', atomicNumber: 10, atomicMass: 20.180}),
  (na:ChemicalElement {symbol: 'Na', name: 'Sodium', atomicNumber: 11, atomicMass: 22.990}),
  (mg:ChemicalElement {symbol: 'Mg', name: 'Magnesium', atomicNumber: 12, atomicMass: 24.305}),
  (al:ChemicalElement {symbol: 'Al', name: 'Aluminum', atomicNumber: 13, atomicMass: 26.982}),
  (si:ChemicalElement {symbol: 'Si', name: 'Silicon', atomicNumber: 14, atomicMass: 28.085}),
  (s:ChemicalElement {symbol: 'S', name: 'Sulfur', atomicNumber: 16, atomicMass: 32.065}),
  (ar:ChemicalElement {symbol: 'Ar', name: 'Argon', atomicNumber: 18, atomicMass: 39.948}),
  (ca:ChemicalElement {symbol: 'Ca', name: 'Calcium', atomicNumber: 20, atomicMass: 40.078}),
  (fe:ChemicalElement {symbol: 'Fe', name: 'Iron', atomicNumber: 26, atomicMass: 55.845}),
  (ni:ChemicalElement {symbol: 'Ni', name: 'Nickel', atomicNumber: 28, atomicMass: 58.693});

// Create data sources for external APIs
CREATE 
  (nasa:DataSource {
    id: 'nasa-api',
    name: 'NASA Open Data API',
    url: 'https://api.nasa.gov',
    type: 'nasa',
    isActive: true,
    lastSync: datetime(),
    syncInterval: 60
  }),
  (esa:DataSource {
    id: 'esa-archives',
    name: 'ESA Science Archives',
    url: 'https://archives.esac.esa.int',
    type: 'esa',
    isActive: true,
    lastSync: datetime(),
    syncInterval: 1440
  }),
  (mpc:DataSource {
    id: 'minor-planet-center',
    name: 'Minor Planet Center',
    url: 'https://minorplanetcenter.net/web_service',
    type: 'mpc',
    isActive: true,
    lastSync: datetime(),
    syncInterval: 720
  }),
  (gaia:DataSource {
    id: 'gaia-mission',
    name: 'Gaia Data Release',
    url: 'https://gea.esac.esa.int/archive',
    type: 'gaia',
    isActive: true,
    lastSync: datetime(),
    syncInterval: 10080
  });