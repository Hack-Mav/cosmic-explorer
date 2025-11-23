import request from 'supertest';
import app from '../../index';
import { DatabaseConfig } from '../../config/database';
import { CelestialObject } from '@cosmic-explorer/types';

describe('Search Service Integration Tests', () => {
  let server: any;
  const testObjects: CelestialObject[] = [];

  beforeAll(async () => {
    // Initialize test database connections
    try {
      await DatabaseConfig.initializeNeo4j();
      console.log('Test database initialized');
    } catch (error) {
      console.warn('Test database initialization failed, proceeding with mocked tests:', error);
    }

    // Start test server
    server = app.listen(0); // Use random port

    // Create test data for search testing
    await createTestData();
  });

  afterAll(async () => {
    // Clean up test data
    try {
      await DatabaseConfig.closeConnections();
    } catch (error) {
      console.warn('Error closing database connections:', error);
    }
    
    if (server) {
      server.close();
    }
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  async function createTestData() {
    const testData: Omit<CelestialObject, 'id' | 'lastUpdated'>[] = [
      {
        name: 'Alpha Centauri',
        alternativeNames: ['Rigil Kentaurus', 'Toliman'],
        type: 'star',
        classification: 'Binary Star System',
        coordinates: {
          rightAscension: 219.9,
          declination: -60.8,
          distance: 4.37
        },
        physicalProperties: {
          mass: 2.0e30,
          radius: 696000,
          density: 1400,
          gravity: 280,
          temperature: 5790,
          rotationPeriod: 22.0
        },
        discoveryInfo: {
          discoveredBy: 'Ancient',
          relatedMissions: ['Gaia']
        },
        visualizationData: {
          thumbnailUrl: 'https://example.com/alpha-centauri.jpg',
          textureUrls: [],
          color: '#FFFFAA'
        }
      },
      {
        name: 'Betelgeuse',
        alternativeNames: ['Alpha Orionis'],
        type: 'star',
        classification: 'Red Supergiant',
        coordinates: {
          rightAscension: 88.8,
          declination: 7.4,
          distance: 642.5
        },
        physicalProperties: {
          mass: 2.0e31,
          radius: 887000000,
          density: 1.0,
          gravity: 0.05,
          temperature: 3500,
          rotationPeriod: 17.0
        },
        discoveryInfo: {
          discoveredBy: 'Ancient',
          relatedMissions: ['Hubble']
        },
        visualizationData: {
          thumbnailUrl: 'https://example.com/betelgeuse.jpg',
          textureUrls: [],
          color: '#FF6B6B'
        }
      },
      {
        name: 'Sirius',
        alternativeNames: ['Alpha Canis Majoris', 'Dog Star'],
        type: 'star',
        classification: 'Binary Star System',
        coordinates: {
          rightAscension: 101.3,
          declination: -16.7,
          distance: 8.6
        },
        physicalProperties: {
          mass: 4.0e30,
          radius: 1190000,
          density: 500,
          gravity: 200,
          temperature: 9940,
          rotationPeriod: 10.0
        },
        discoveryInfo: {
          discoveredBy: 'Ancient',
          relatedMissions: ['Chandra']
        },
        visualizationData: {
          thumbnailUrl: 'https://example.com/sirius.jpg',
          textureUrls: [],
          color: '#A4C2FF'
        }
      },
      {
        name: 'Ceres',
        alternativeNames: ['1 Ceres'],
        type: 'asteroid',
        classification: 'Dwarf Planet',
        coordinates: {
          rightAscension: 210.5,
          declination: -15.0,
          distance: 2.77
        },
        physicalProperties: {
          mass: 9.39e20,
          radius: 473000,
          density: 2160,
          gravity: 0.028,
          temperature: 168,
          rotationPeriod: 9.07
        },
        discoveryInfo: {
          discoveredBy: 'Giuseppe Piazzi',
          discoveryDate: new Date('1801-01-01'),
          relatedMissions: ['Dawn']
        },
        visualizationData: {
          thumbnailUrl: 'https://example.com/ceres.jpg',
          textureUrls: [],
          color: '#C0C0C0'
        }
      }
    ];

    // Create test objects
    for (const objectData of testData) {
      try {
        const response = await request(app)
          .post('/api/catalog/objects')
          .send(objectData)
          .expect(201);
        testObjects.push(response.body);
      } catch (error) {
        console.warn('Failed to create test object:', error);
      }
    }
  }

  describe('Autocomplete Search', () => {
    it('should return autocomplete suggestions for partial names', async () => {
      const response = await request(app)
        .get('/api/search/autocomplete')
        .query({ q: 'Al' })
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThan(0);
      
      // Should include Alpha Centauri
      const alphaCentauri = response.body.find((result: any) => 
        result.name === 'Alpha Centauri'
      );
      expect(alphaCentauri).toBeDefined();
    });

    it('should return suggestions for alternative names', async () => {
      const response = await request(app)
        .get('/api/search/autocomplete')
        .query({ q: 'Rigil' })
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      
      // Should include Alpha Centauri (alternative name: Rigil Kentaurus)
      const alphaCentauri = response.body.find((result: any) => 
        result.name === 'Alpha Centauri'
      );
      expect(alphaCentauri).toBeDefined();
    });

    it('should limit number of suggestions', async () => {
      const response = await request(app)
        .get('/api/search/autocomplete')
        .query({ q: 'a', limit: 2 })
        .expect(200);

      expect(response.body.length).toBeLessThanOrEqual(2);
    });

    it('should handle empty query', async () => {
      const response = await request(app)
        .get('/api/search/autocomplete')
        .expect(400);

      expect(response.body).toHaveProperty('error');
    });

    it('should return empty results for non-matching query', async () => {
      const response = await request(app)
        .get('/api/search/autocomplete')
        .query({ q: 'XYZ123' })
        .expect(200);

      expect(response.body).toEqual([]);
    });
  });

  describe('Advanced Search', () => {
    it('should search by object type', async () => {
      const response = await request(app)
        .get('/api/search/advanced')
        .query({ type: 'star' })
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThan(0);
      
      // All results should be stars
      response.body.forEach((result: any) => {
        expect(result.type).toBe('star');
      });
    });

    it('should search by classification', async () => {
      const response = await request(app)
        .get('/api/search/advanced')
        .query({ classification: 'Binary Star System' })
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      
      // All results should have the specified classification
      response.body.forEach((result: any) => {
        expect(result.classification).toBe('Binary Star System');
      });
    });

    it('should search by distance range', async () => {
      const response = await request(app)
        .get('/api/search/advanced')
        .query({ 
          minDistance: 1,
          maxDistance: 10
        })
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      
      // All results should be within distance range
      response.body.forEach((result: any) => {
        expect(result.coordinates.distance).toBeGreaterThanOrEqual(1);
        expect(result.coordinates.distance).toBeLessThanOrEqual(10);
      });
    });

    it('should search by temperature range', async () => {
      const response = await request(app)
        .get('/api/search/advanced')
        .query({ 
          minTemperature: 5000,
          maxTemperature: 6000
        })
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      
      // All results should be within temperature range
      response.body.forEach((result: any) => {
        if (result.physicalProperties?.temperature) {
          expect(result.physicalProperties.temperature).toBeGreaterThanOrEqual(5000);
          expect(result.physicalProperties.temperature).toBeLessThanOrEqual(6000);
        }
      });
    });

    it('should combine multiple filters', async () => {
      const response = await request(app)
        .get('/api/search/advanced')
        .query({ 
          type: 'star',
          classification: 'Binary Star System',
          maxDistance: 10
        })
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      
      // All results should match all criteria
      response.body.forEach((result: any) => {
        expect(result.type).toBe('star');
        expect(result.classification).toBe('Binary Star System');
        expect(result.coordinates.distance).toBeLessThanOrEqual(10);
      });
    });

    it('should support pagination', async () => {
      // First page
      const firstPage = await request(app)
        .get('/api/search/advanced')
        .query({ 
          type: 'star',
          page: 1,
          limit: 2
        })
        .expect(200);

      expect(Array.isArray(firstPage.body)).toBe(true);
      expect(firstPage.body.length).toBeLessThanOrEqual(2);

      // Second page (if there are more results)
      if (firstPage.body.length === 2) {
        const secondPage = await request(app)
          .get('/api/search/advanced')
          .query({ 
            type: 'star',
            page: 2,
            limit: 2
          })
          .expect(200);

        // Pages should not contain the same objects
        const firstPageIds = firstPage.body.map((item: any) => item.id);
        const secondPageIds = secondPage.body.map((item: any) => item.id);
        
        const overlap = firstPageIds.filter((id: string) => 
          secondPageIds.includes(id)
        );
        expect(overlap).toHaveLength(0);
      }
    });

    it('should return search metadata', async () => {
      const response = await request(app)
        .get('/api/search/advanced')
        .query({ type: 'star' })
        .expect(200);

      // Response should include pagination metadata
      expect(response.body).toHaveProperty('data');
      expect(response.body).toHaveProperty('pagination');
      expect(response.body.pagination).toHaveProperty('page');
      expect(response.body.pagination).toHaveProperty('limit');
      expect(response.body.pagination).toHaveProperty('total');
      expect(response.body.pagination).toHaveProperty('totalPages');
    });
  });

  describe('Filter Suggestions', () => {
    it('should return available object types', async () => {
      const response = await request(app)
        .get('/api/search/filters')
        .query({ type: 'objectTypes' })
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThan(0);
      expect(response.body).toContain('star');
    });

    it('should return available classifications', async () => {
      const response = await request(app)
        .get('/api/search/filters')
        .query({ type: 'classifications' })
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThan(0);
    });

    it('should return distance ranges', async () => {
      const response = await request(app)
        .get('/api/search/filters')
        .query({ type: 'distanceRanges' })
        .expect(200);

      expect(response.body).toHaveProperty('min');
      expect(response.body).toHaveProperty('max');
      expect(typeof response.body.min).toBe('number');
      expect(typeof response.body.max).toBe('number');
    });

    it('should handle invalid filter type', async () => {
      const response = await request(app)
        .get('/api/search/filters')
        .query({ type: 'invalid' })
        .expect(400);

      expect(response.body).toHaveProperty('error');
    });
  });

  describe('Cache Management', () => {
    it('should clear search cache', async () => {
      const response = await request(app)
        .post('/api/search/cache/clear')
        .expect(200);

      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toContain('cache cleared');
    });
  });
});
