import { DataSyncScheduler } from '../../src/services/dataSyncScheduler';
import { ExternalDataFetcher } from '../../src/services/externalDataFetcher';
import { DataTransformer } from '../../src/services/dataTransformer';
import { WebSocketManager } from '../../src/services/websocketManager';
import { RedisManager } from '../../src/config/redis';
import { CelestialObject, ObjectType } from '@cosmic-explorer/types';

describe('Data Synchronization Performance Tests', () => {
  let redis: RedisManager;
  let dataFetcher: ExternalDataFetcher;
  let dataTransformer: DataTransformer;
  let wsManager: WebSocketManager;
  let syncScheduler: DataSyncScheduler;
  const TEST_PORT = 3006;

  beforeAll(async () => {
    // Setup Redis
    redis = new RedisManager();
    await redis.connect();
    
    // Setup services
    dataFetcher = new ExternalDataFetcher();
    dataTransformer = new DataTransformer();
    
    // Setup mock WebSocket manager
    const mockServer = {
      on: jest.fn(),
      use: jest.fn(),
      emit: jest.fn(),
      close: jest.fn()
    } as any;
    
    wsManager = new WebSocketManager(mockServer, redis);
    
    // Setup sync scheduler
    syncScheduler = new DataSyncScheduler(redis, dataFetcher, dataTransformer, wsManager);
  });

  afterAll(async () => {
    await syncScheduler.shutdown();
    await redis.disconnect();
  });

  describe('External Data Fetching Performance', () => {
    test('should fetch data from multiple sources concurrently', async () => {
      const sources = ['nasa', 'mpc', 'jpl'];
      const objectTypes: ObjectType[] = ['planet', 'asteroid', 'comet'];
      
      const startTime = Date.now();
      
      // Fetch data from all sources concurrently
      const fetchPromises = sources.map(source => 
        objectTypes.map(objectType => 
          dataFetcher.fetchData(source, objectType, { limit: 50 })
        )
      ).flat();
      
      const results = await Promise.allSettled(fetchPromises);
      const fetchTime = Date.now() - startTime;
      
      // Verify most fetches succeeded
      const successfulFetches = results.filter(result => result.status === 'fulfilled').length;
      expect(successfulFetches).toBeGreaterThan(fetchPromises.length * 0.8); // At least 80% success rate
      
      // Concurrent fetching should be efficient (under 10 seconds)
      expect(fetchTime).toBeLessThan(10000);
      
      console.log(`Fetched data from ${sources.length} sources for ${objectTypes.length} object types in ${fetchTime}ms`);
      console.log(`Success rate: ${successfulFetches}/${fetchPromises.length} (${(successfulFetches/fetchPromises.length*100).toFixed(1)}%)`);
    }, 15000);

    test('should handle rate limiting gracefully', async () => {
      const source = 'nasa';
      const objectType = 'planet';
      const requestCount = 20;
      
      const startTime = Date.now();
      
      // Make rapid requests to test rate limiting
      const fetchPromises = Array.from({ length: requestCount }, () =>
        dataFetcher.fetchData(source, objectType, { limit: 10 })
      );
      
      const results = await Promise.allSettled(fetchPromises);
      const totalTime = Date.now() - startTime;
      
      // Some requests might be rate limited but should eventually succeed
      const successfulFetches = results.filter(result => result.status === 'fulfilled').length;
      expect(successfulFetches).toBeGreaterThan(requestCount * 0.7); // At least 70% success rate
      
      // Rate limiting should prevent overwhelming the API
      expect(totalTime).toBeGreaterThan(1000); // Should take some time due to rate limiting
      
      console.log(`Rate limiting test: ${successfulFetches}/${requestCount} requests successful in ${totalTime}ms`);
    }, 30000);
  });

  describe('Data Transformation Performance', () => {
    test('should transform large datasets efficiently', async () => {
      // Create large mock dataset
      const largeDataset = generateMockCelestialData(1000);
      
      const startTime = Date.now();
      const transformedObjects = await dataTransformer.transform(largeDataset, 'planet');
      const transformTime = Date.now() - startTime;
      
      // Verify transformation
      expect(transformedObjects.length).toBeGreaterThan(0);
      expect(transformedObjects.length).toBeLessThanOrEqual(largeDataset.length);
      
      // Transformation should be efficient (under 5 seconds for 1000 objects)
      expect(transformTime).toBeLessThan(5000);
      
      console.log(`Transformed ${largeDataset.length} objects to ${transformedObjects.length} valid objects in ${transformTime}ms`);
    }, 10000);

    test('should handle malformed data gracefully', async () => {
      // Create dataset with various data quality issues
      const malformedDataset = generateMalformedCelestialData(500);
      
      const startTime = Date.now();
      const transformedObjects = await dataTransformer.transform(malformedDataset, 'asteroid');
      const transformTime = Date.now() - startTime;
      
      // Should handle malformed data without crashing
      expect(transformedObjects.length).toBeGreaterThanOrEqual(0);
      
      // Should still be efficient even with error handling
      expect(transformTime).toBeLessThan(3000);
      
      console.log(`Processed ${malformedDataset.length} malformed objects, ${transformedObjects.length} valid results in ${transformTime}ms`);
    }, 10000);
  });

  describe('Sync Job Performance', () => {
    test('should execute sync jobs efficiently', async () => {
      // Create a test sync job
      const testJobId = 'performance-test-job';
      
      // Mock the data fetching to return test data
      const mockData = generateMockCelestialData(100);
      jest.spyOn(dataFetcher, 'fetchData').mockResolvedValue(mockData);
      
      const startTime = Date.now();
      const result = await syncScheduler.forceRunJob(testJobId);
      const executionTime = Date.now() - startTime;
      
      // Verify job execution
      expect(result.success).toBe(true);
      expect(result.processed).toBeGreaterThan(0);
      expect(result.duration).toBeLessThan(10000); // Should complete within 10 seconds
      
      // Overall execution should be efficient
      expect(executionTime).toBeLessThan(15000);
      
      console.log(`Sync job executed: ${result.processed} objects processed in ${result.duration}ms (total: ${executionTime}ms)`);
      
      // Restore original method
      jest.restoreAllMocks();
    }, 20000);

    test('should handle job failures and retries', async () => {
      const testJobId = 'failure-test-job';
      
      // Mock data fetcher to throw errors
      jest.spyOn(dataFetcher, 'fetchData').mockRejectedValue(new Error('Simulated fetch failure'));
      
      const startTime = Date.now();
      
      // Attempt to run the job (should fail and retry)
      const result = await syncScheduler.forceRunJob(testJobId);
      const totalTime = Date.now() - startTime;
      
      // Job should fail gracefully
      expect(result.success).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
      
      // Failure handling should be fast
      expect(totalTime).toBeLessThan(5000);
      
      console.log(`Job failure handled in ${totalTime}ms with ${result.errors.length} errors`);
      
      // Restore original method
      jest.restoreAllMocks();
    }, 10000);
  });

  describe('Cache Performance During Sync', () => {
    test('should cache data efficiently during sync', async () => {
      const objectCount = 200;
      const mockData = generateMockCelestialData(objectCount);
      
      // Mock data fetcher
      jest.spyOn(dataFetcher, 'fetchData').mockResolvedValue(mockData);
      
      // Clear cache before test
      const keys = await redis.keys('*');
      if (keys.length > 0) {
        await redis.getClient().del(keys);
      }
      
      const startTime = Date.now();
      
      // Run sync job
      const result = await syncScheduler.forceRunJob('cache-performance-test');
      
      // Check cache performance
      const cacheStartTime = Date.now();
      const cachedPositions = [];
      const cachedObjects = [];
      
      for (let i = 0; i < objectCount; i++) {
        const objectId = mockData[i].id || `object-${i}`;
        const position = await redis.get(`position:${objectId}`);
        const object = await redis.get(`object:${objectId}`);
        
        if (position) cachedPositions.push(position);
        if (object) cachedObjects.push(object);
      }
      
      const cacheTime = Date.now() - cacheStartTime;
      const totalTime = Date.now() - startTime;
      
      // Verify caching
      expect(cachedPositions.length).toBeGreaterThan(0);
      expect(cachedObjects.length).toBeGreaterThan(0);
      
      // Cache operations should be fast
      expect(cacheTime).toBeLessThan(1000);
      
      console.log(`Cached ${cachedObjects.length} objects and ${cachedPositions.length} positions in ${cacheTime}ms`);
      console.log(`Total sync with caching: ${totalTime}ms`);
      
      // Restore original method
      jest.restoreAllMocks();
    }, 15000);

    test('should handle cache invalidation efficiently', async () => {
      // Populate cache with test data
      const objectCount = 100;
      const objectIds = Array.from({ length: objectCount }, (_, i) => `cache-invalidation-test-${i}`);
      
      // Add test data to cache
      for (const objectId of objectIds) {
        await redis.set(`position:${objectId}`, { objectId, timestamp: Date.now() }, 300);
        await redis.set(`object:${objectId}`, { id: objectId, name: `Test ${objectId}` }, 3600);
      }
      
      // Verify cache is populated
      const beforeKeys = await redis.keys('*');
      expect(beforeKeys.length).toBe(objectCount * 2);
      
      const startTime = Date.now();
      
      // Invalidate by object type (mock implementation)
      const invalidatedCount = await invalidateCacheByPattern(redis, 'cache-invalidation-test-*');
      
      const invalidationTime = Date.now() - startTime;
      
      // Verify invalidation
      expect(invalidatedCount).toBe(objectCount * 2);
      
      // Invalidation should be fast
      expect(invalidationTime).toBeLessThan(1000);
      
      console.log(`Invalidated ${invalidatedCount} cache entries in ${invalidationTime}ms`);
    }, 10000);
  });

  describe('Concurrent Sync Operations', () => {
    test('should handle multiple concurrent sync jobs', async () => {
      const jobCount = 5;
      const objectsPerJob = 50;
      
      // Mock data fetcher to return different data for each job
      jest.spyOn(dataFetcher, 'fetchData').mockImplementation((source, objectType) => {
        const mockData = generateMockCelestialData(objectsPerJob);
        return Promise.resolve(mockData);
      });
      
      const startTime = Date.now();
      
      // Run multiple sync jobs concurrently
      const syncPromises = Array.from({ length: jobCount }, (_, i) =>
        syncScheduler.forceRunJob(`concurrent-test-${i}`)
      );
      
      const results = await Promise.allSettled(syncPromises);
      const totalTime = Date.now() - startTime;
      
      // Verify all jobs completed
      const successfulJobs = results.filter(result => result.status === 'fulfilled').length;
      expect(successfulJobs).toBe(jobCount);
      
      // Concurrent execution should be efficient
      expect(totalTime).toBeLessThan(20000);
      
      let totalProcessed = 0;
      for (const result of results) {
        if (result.status === 'fulfilled') {
          totalProcessed += result.value.processed;
        }
      }
      
      console.log(`Ran ${jobCount} concurrent sync jobs, processed ${totalProcessed} objects in ${totalTime}ms`);
      
      // Restore original method
      jest.restoreAllMocks();
    }, 30000);
  });
});

// Helper functions
function generateMockCelestialData(count: number): any[] {
  const objects = [];
  
  for (let i = 0; i < count; i++) {
    objects.push({
      id: `mock-object-${i}`,
      name: `Mock Object ${i}`,
      type: 'planet',
      coordinates: {
        rightAscension: Math.random() * 360,
        declination: (Math.random() - 0.5) * 180,
        distance: Math.random() * 100
      },
      physicalProperties: {
        mass: Math.random() * 1e30,
        radius: Math.random() * 1e7,
        temperature: 200 + Math.random() * 3000
      },
      orbitalData: {
        semiMajorAxis: 0.1 + Math.random() * 50,
        eccentricity: Math.random() * 0.5,
        inclination: Math.random() * 30,
        orbitalPeriod: 100 + Math.random() * 10000
      },
      discoveryInfo: {
        discoveredBy: 'Mock Discoverer',
        discoveryDate: new Date('2000-01-01'),
        relatedMissions: []
      }
    });
  }
  
  return objects;
}

function generateMalformedCelestialData(count: number): any[] {
  const objects = [];
  
  for (let i = 0; i < count; i++) {
    const object: any = {};
    
    // Randomly omit required fields
    if (Math.random() > 0.3) {
      object.id = `malformed-${i}`;
    }
    
    if (Math.random() > 0.2) {
      object.name = `Malformed Object ${i}`;
    }
    
    // Add invalid data
    if (Math.random() > 0.5) {
      object.coordinates = {
        rightAscension: 'invalid',
        declination: null,
        distance: -1
      };
    }
    
    // Add some valid data
    if (Math.random() > 0.4) {
      object.type = 'planet';
    }
    
    // Add nested invalid data
    if (Math.random() > 0.6) {
      object.orbitalData = {
        semiMajorAxis: 'not-a-number',
        eccentricity: 2.5, // Invalid (> 1)
        inclination: 'invalid-angle'
      };
    }
    
    objects.push(object);
  }
  
  return objects;
}

async function invalidateCacheByPattern(redis: RedisManager, pattern: string): Promise<number> {
  const keys = await redis.keys(pattern);
  if (keys.length === 0) {
    return 0;
  }
  
  await redis.getClient().del(keys);
  return keys.length;
}
