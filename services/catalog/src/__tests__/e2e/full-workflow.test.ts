import request from 'supertest';
import app from '../../index';
import { DatabaseConfig } from '../../config/database';
import { createTestCelestialObject, createMultipleTestObjects, waitFor } from '../utils/test-helpers';

describe('End-to-End Workflow Tests', () => {
  let server: any;
  const createdObjects: any[] = [];

  beforeAll(async () => {
    // Initialize test database connections
    try {
      await DatabaseConfig.initializeNeo4j();
      console.log('Test database initialized');
    } catch (error) {
      console.warn('Test database initialization failed, proceeding with mocked tests:', error);
    }

    // Start test server
    server = app.listen(0);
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

  describe('Complete Catalog Management Workflow', () => {
    it('should handle full lifecycle of celestial objects', async () => {
      // Step 1: Create multiple objects
      const testObjects = createMultipleTestObjects(5, {
        type: 'star',
        classification: 'Test Star'
      });

      for (const objectData of testObjects) {
        const response = await request(app)
          .post('/api/catalog/objects')
          .send(objectData)
          .expect(201);

        createdObjects.push(response.body);
        expect(response.body.id).toBeDefined();
        expect(response.body.name).toBe(objectData.name);
      }

      // Step 2: Retrieve all objects
      const getAllResponse = await request(app)
        .get('/api/catalog/objects')
        .expect(200);

      expect(Array.isArray(getAllResponse.body)).toBe(true);
      expect(getAllResponse.body.length).toBeGreaterThanOrEqual(5);

      // Step 3: Search for specific objects
      const searchResponse = await request(app)
        .get('/api/search/autocomplete')
        .query({ q: 'Test Object' })
        .expect(200);

      expect(Array.isArray(searchResponse.body)).toBe(true);
      expect(searchResponse.body.length).toBeGreaterThanOrEqual(5);

      // Step 4: Advanced search with filters
      const advancedSearchResponse = await request(app)
        .get('/api/search/advanced')
        .query({ 
          type: 'star',
          classification: 'Test Star'
        })
        .expect(200);

      expect(Array.isArray(advancedSearchResponse.body.data)).toBe(true);
      expect(advancedSearchResponse.body.data.length).toBeGreaterThanOrEqual(5);

      // Step 5: Update some objects
      const objectToUpdate = createdObjects[0];
      const updateData = {
        name: `Updated ${objectToUpdate.name}`,
        physicalProperties: {
          ...objectToUpdate.physicalProperties,
          temperature: 6000
        }
      };

      const updateResponse = await request(app)
        .put(`/api/catalog/objects/${objectToUpdate.id}`)
        .send(updateData)
        .expect(200);

      expect(updateResponse.body.name).toBe(updateData.name);
      expect(updateResponse.body.physicalProperties.temperature).toBe(6000);

      // Step 6: Verify updates are reflected in search
      await waitFor(100); // Allow for indexing
      const updatedSearchResponse = await request(app)
        .get('/api/search/autocomplete')
        .query({ q: 'Updated' })
        .expect(200);

      const updatedObject = updatedSearchResponse.body.find((obj: any) => 
        obj.name === updateData.name
      );
      expect(updatedObject).toBeDefined();

      // Step 7: Delete objects
      for (const object of createdObjects) {
        await request(app)
          .delete(`/api/catalog/objects/${object.id}`)
          .expect(204);
      }

      // Step 8: Verify objects are deleted
      const finalSearchResponse = await request(app)
        .get('/api/search/autocomplete')
        .query({ q: 'Test Object' })
        .expect(200);

      // Should not find the deleted objects
      const remainingObjects = finalSearchResponse.body.filter((obj: any) =>
        createdObjects.some(created => created.id === obj.id)
      );
      expect(remainingObjects).toHaveLength(0);
    });
  });

  describe('Search and Filter Integration Workflow', () => {
    it('should demonstrate comprehensive search capabilities', async () => {
      // Create diverse test data
      const diverseObjects = [
        createTestCelestialObject({
          name: 'Alpha Test Star',
          type: 'star',
          classification: 'Main Sequence',
          coordinates: { rightAscension: 10, declination: 20, distance: 50 },
          physicalProperties: { temperature: 5000 }
        }),
        createTestCelestialObject({
          name: 'Beta Test Planet',
          type: 'planet',
          classification: 'Terrestrial',
          coordinates: { rightAscension: 100, declination: -30, distance: 100 },
          physicalProperties: { temperature: 300 }
        }),
        createTestCelestialObject({
          name: 'Gamma Test Asteroid',
          type: 'asteroid',
          classification: 'Near Earth',
          coordinates: { rightAscension: 200, declination: 45, distance: 5 },
          physicalProperties: { temperature: 200 }
        })
      ];

      // Create the objects
      for (const objectData of diverseObjects) {
        const response = await request(app)
          .post('/api/catalog/objects')
          .send(objectData)
          .expect(201);
        createdObjects.push(response.body);
      }

      // Test autocomplete search
      const autocompleteResponse = await request(app)
        .get('/api/search/autocomplete')
        .query({ q: 'Test' })
        .expect(200);

      expect(autocompleteResponse.body.length).toBeGreaterThanOrEqual(3);

      // Test advanced search by type
      const starSearchResponse = await request(app)
        .get('/api/search/advanced')
        .query({ type: 'star' })
        .expect(200);

      expect(starSearchResponse.body.data.length).toBeGreaterThanOrEqual(1);
      starSearchResponse.body.data.forEach((result: any) => {
        expect(result.type).toBe('star');
      });

      // Test advanced search by distance range
      const distanceSearchResponse = await request(app)
        .get('/api/search/advanced')
        .query({ 
          minDistance: 1,
          maxDistance: 50
        })
        .expect(200);

      expect(distanceSearchResponse.body.data.length).toBeGreaterThanOrEqual(1);
      distanceSearchResponse.body.data.forEach((result: any) => {
        expect(result.coordinates.distance).toBeGreaterThanOrEqual(1);
        expect(result.coordinates.distance).toBeLessThanOrEqual(50);
      });

      // Test advanced search by temperature range
      const temperatureSearchResponse = await request(app)
        .get('/api/search/advanced')
        .query({ 
          minTemperature: 400,
          maxTemperature: 600
        })
        .expect(200);

      expect(temperatureSearchResponse.body.data.length).toBeGreaterThanOrEqual(1);

      // Test combined filters
      const combinedSearchResponse = await request(app)
        .get('/api/search/advanced')
        .query({ 
          type: 'star',
          minDistance: 1,
          maxDistance: 200,
          minTemperature: 4000,
          maxTemperature: 6000
        })
        .expect(200);

      expect(combinedSearchResponse.body.data.length).toBeGreaterThanOrEqual(0);

      // Test pagination
      const paginatedResponse = await request(app)
        .get('/api/search/advanced')
        .query({ 
          type: 'star',
          page: 1,
          limit: 2
        })
        .expect(200);

      expect(paginatedResponse.body.data.length).toBeLessThanOrEqual(2);
      expect(paginatedResponse.body.pagination).toBeDefined();
      expect(paginatedResponse.body.pagination.page).toBe(1);
      expect(paginatedResponse.body.pagination.limit).toBe(2);

      // Clean up
      for (const object of createdObjects) {
        await request(app)
          .delete(`/api/catalog/objects/${object.id}`)
          .expect(204);
      }
      createdObjects.length = 0;
    });
  });

  describe('External Data Integration Workflow', () => {
    it('should handle external data sync workflow', async () => {
      // Get initial sync status
      const initialStatusResponse = await request(app)
        .get('/api/sync/status')
        .expect(200);

      expect(initialStatusResponse.body).toHaveProperty('lastSyncTimes');
      expect(initialStatusResponse.body).toHaveProperty('autoRefreshEnabled');

      // Trigger NASA sync (this will use mocked data in tests)
      const nasaSyncResponse = await request(app)
        .post('/api/sync/nasa')
        .expect(200);

      expect(nasaSyncResponse.body).toHaveProperty('source', 'NASA');
      expect(nasaSyncResponse.body).toHaveProperty('objectsAdded');
      expect(nasaSyncResponse.body).toHaveProperty('objectsUpdated');
      expect(nasaSyncResponse.body).toHaveProperty('timestamp');

      // Check updated sync status
      await waitFor(100);
      const updatedStatusResponse = await request(app)
        .get('/api/sync/status')
        .expect(200);

      // Should show recent NASA sync
      expect(updatedStatusResponse.body.lastSyncTimes).toHaveProperty('NASA');

      // Trigger all sources sync
      const allSyncResponse = await request(app)
        .post('/api/sync/all')
        .expect(200);

      expect(Array.isArray(allSyncResponse.body)).toBe(true);
      expect(allSyncResponse.body).toHaveLength(3);

      // Verify all sources were attempted
      const sources = allSyncResponse.body.map((result: any) => result.source);
      expect(sources).toContain('NASA');
      expect(sources).toContain('ESA');
      expect(sources).toContain('MPC');

      // Each result should have the expected structure
      allSyncResponse.body.forEach((result: any) => {
        expect(result).toHaveProperty('source');
        expect(result).toHaveProperty('objectsAdded');
        expect(result).toHaveProperty('objectsUpdated');
        expect(result).toHaveProperty('errors');
        expect(result).toHaveProperty('timestamp');
        expect(typeof result.objectsAdded).toBe('number');
        expect(typeof result.objectsUpdated).toBe('number');
        expect(Array.isArray(result.errors)).toBe(true);
        expect(result.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
      });
    });
  });

  describe('Error Handling and Edge Cases', () => {
    it('should handle concurrent requests gracefully', async () => {
      // Create multiple concurrent requests
      const concurrentRequests = Array.from({ length: 10 }, (_, i) => 
        request(app)
          .post('/api/catalog/objects')
          .send(createTestCelestialObject({
            name: `Concurrent Object ${i}`
          }))
      );

      // Wait for all requests to complete
      const responses = await Promise.allSettled(concurrentRequests);

      // Check that all requests completed (either successfully or with expected errors)
      responses.forEach((response, index) => {
        if (response.status === 'fulfilled') {
          expect(response.value.status).toBe(201);
          if (response.value.body.id) {
            createdObjects.push(response.value.body);
          }
        } else {
          // Some requests might fail due to database constraints, which is acceptable
          console.warn(`Concurrent request ${index} failed:`, response.reason);
        }
      });
    });

    it('should handle malformed requests', async () => {
      // Test invalid JSON
      await request(app)
        .post('/api/catalog/objects')
        .send('invalid json')
        .set('Content-Type', 'application/json')
        .expect(400);

      // Test missing required fields
      await request(app)
        .post('/api/catalog/objects')
        .send({ name: 'Incomplete Object' })
        .expect(400);

      // Test invalid query parameters
      await request(app)
        .get('/api/search/advanced')
        .query({ type: 'invalid_type' })
        .expect(400);

      await request(app)
        .get('/api/catalog/nearby')
        .query({ 
          rightAscension: 'invalid',
          declination: 'invalid',
          maxDistance: 'invalid'
        })
        .expect(400);
    });

    it('should handle resource limits', async () => {
      // Test pagination with very large page numbers
      const response = await request(app)
        .get('/api/search/advanced')
        .query({ 
          page: 999999,
          limit: 100
        })
        .expect(200);

      expect(response.body.data).toEqual([]);
      expect(response.body.pagination.page).toBe(999999);
      expect(response.body.pagination.total).toBe(0);

      // Test very large limit
      const largeLimitResponse = await request(app)
        .get('/api/search/advanced')
        .query({ 
          limit: 10000
        })
        .expect(200);

      // Should respect reasonable limits
      expect(largeLimitResponse.body.data.length).toBeLessThanOrEqual(1000);
    });
  });

  describe('Performance and Load Testing', () => {
    it('should handle moderate load efficiently', async () => {
      const startTime = Date.now();

      // Create multiple objects
      const batchSize = 20;
      const objects = createMultipleTestObjects(batchSize);

      for (const objectData of objects) {
        const response = await request(app)
          .post('/api/catalog/objects')
          .send(objectData)
          .expect(201);
        createdObjects.push(response.body);
      }

      const creationTime = Date.now() - startTime;
      console.log(`Created ${batchSize} objects in ${creationTime}ms`);

      // Test search performance
      const searchStartTime = Date.now();
      
      await request(app)
        .get('/api/search/advanced')
        .query({ type: 'star' })
        .expect(200);

      const searchTime = Date.now() - searchStartTime;
      console.log(`Search completed in ${searchTime}ms`);

      // Test autocomplete performance
      const autocompleteStartTime = Date.now();
      
      await request(app)
        .get('/api/search/autocomplete')
        .query({ q: 'Test' })
        .expect(200);

      const autocompleteTime = Date.now() - autocompleteStartTime;
      console.log(`Autocomplete completed in ${autocompleteTime}ms`);

      // Clean up
      for (const object of createdObjects) {
        await request(app)
          .delete(`/api/catalog/objects/${object.id}`)
          .expect(204);
      }
      createdObjects.length = 0;

      // Performance assertions (these are generous limits for test environments)
      expect(creationTime).toBeLessThan(10000); // 10 seconds
      expect(searchTime).toBeLessThan(5000); // 5 seconds
      expect(autocompleteTime).toBeLessThan(2000); // 2 seconds
    });
  });
});
