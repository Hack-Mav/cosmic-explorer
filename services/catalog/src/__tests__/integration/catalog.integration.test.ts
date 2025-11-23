import request from 'supertest';
import app from '../../index';
import { DatabaseConfig } from '../../config/database';
import { CelestialObject } from '@cosmic-explorer/types';

describe('Catalog Service Integration Tests', () => {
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
    // Reset console mocks
    jest.clearAllMocks();
  });

  describe('Health Check', () => {
    it('should return healthy status', async () => {
      const response = await request(app)
        .get('/health')
        .expect(200);

      expect(response.body).toEqual({
        status: 'healthy',
        service: 'catalog-service',
        timestamp: expect.any(String)
      });
    });
  });

  describe('CRUD Operations', () => {
    const testObject: Omit<CelestialObject, 'id' | 'lastUpdated'> = {
      name: 'Test Star',
      alternativeNames: ['Test Object'],
      type: 'star',
      classification: 'Main Sequence Star',
      coordinates: {
        rightAscension: 12.345,
        declination: 45.678,
        distance: 100.5
      },
      physicalProperties: {
        mass: 1.989e30,
        radius: 696340,
        density: 1408,
        gravity: 274,
        temperature: 5778,
        rotationPeriod: 25.05
      },
      discoveryInfo: {
        discoveredBy: 'Test Observer',
        discoveryDate: new Date('2023-01-01'),
        relatedMissions: ['Test Mission']
      },
      visualizationData: {
        thumbnailUrl: 'https://example.com/test-star.jpg',
        textureUrls: ['https://example.com/texture.jpg'],
        color: '#FFFF00'
      }
    };

    it('should create a new celestial object', async () => {
      const response = await request(app)
        .post('/api/catalog/objects')
        .send(testObject)
        .expect(201);

      expect(response.body).toMatchObject({
        id: expect.any(String),
        ...testObject,
        lastUpdated: expect.any(String)
      });

      testObjects.push(response.body);
    });

    it('should get all celestial objects', async () => {
      const response = await request(app)
        .get('/api/catalog/objects')
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThan(0);
      
      const createdObject = response.body.find((obj: CelestialObject) => 
        obj.name === testObject.name
      );
      expect(createdObject).toBeDefined();
    });

    it('should get a specific celestial object by ID', async () => {
      const createdObject = testObjects[testObjects.length - 1];
      
      const response = await request(app)
        .get(`/api/catalog/objects/${createdObject.id}`)
        .expect(200);

      expect(response.body).toMatchObject(createdObject);
    });

    it('should update a celestial object', async () => {
      const createdObject = testObjects[testObjects.length - 1];
      const updateData = {
        name: 'Updated Test Star',
        physicalProperties: {
          ...createdObject.physicalProperties,
          temperature: 6000
        }
      };

      const response = await request(app)
        .put(`/api/catalog/objects/${createdObject.id}`)
        .send(updateData)
        .expect(200);

      expect(response.body.name).toBe(updateData.name);
      expect(response.body.physicalProperties.temperature).toBe(updateData.physicalProperties.temperature);
    });

    it('should delete a celestial object', async () => {
      const createdObject = testObjects[testObjects.length - 1];

      await request(app)
        .delete(`/api/catalog/objects/${createdObject.id}`)
        .expect(204);

      // Verify object is deleted
      await request(app)
        .get(`/api/catalog/objects/${createdObject.id}`)
        .expect(404);
    });

    it('should validate required fields on creation', async () => {
      const invalidObject = {
        name: 'Invalid Object'
        // Missing required fields
      };

      const response = await request(app)
        .post('/api/catalog/objects')
        .send(invalidObject)
        .expect(400);

      expect(response.body).toHaveProperty('error');
    });

    it('should handle non-existent object retrieval', async () => {
      await request(app)
        .get('/api/catalog/objects/non-existent-id')
        .expect(404);
    });
  });

  describe('Spatial Queries', () => {
    it('should find nearby celestial objects', async () => {
      const response = await request(app)
        .get('/api/catalog/nearby')
        .query({
          rightAscension: 12.345,
          declination: 45.678,
          maxDistance: 10
        })
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
    });

    it('should validate spatial query parameters', async () => {
      const response = await request(app)
        .get('/api/catalog/nearby')
        .query({
          rightAscension: 'invalid',
          declination: 45.678,
          maxDistance: 10
        })
        .expect(400);

      expect(response.body).toHaveProperty('error');
    });
  });

  describe('Basic Search', () => {
    it('should search objects by name', async () => {
      const response = await request(app)
        .get('/api/catalog/search')
        .query({ q: 'Test' })
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
    });

    it('should handle empty search query', async () => {
      const response = await request(app)
        .get('/api/catalog/search')
        .expect(400);

      expect(response.body).toHaveProperty('error');
    });
  });
});
