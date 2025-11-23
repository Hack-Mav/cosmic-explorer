import request from 'supertest';
import app from '../../index';
import { DatabaseConfig } from '../../config/database';
import { ExternalDataService } from '../../services/externalDataService';
import axios from 'axios';

// Mock axios to avoid actual API calls during tests
jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('External API Integration Tests', () => {
  let server: any;
  let externalDataService: ExternalDataService;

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
    
    externalDataService = new ExternalDataService();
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

  describe('NASA API Integration', () => {
    it('should sync NASA NEO data successfully', async () => {
      // Mock NASA API response
      const mockNEOResponse = {
        data: {
          near_earth_objects: {
            '2023-12-01': [
              {
                id: '12345',
                name: 'Test Asteroid',
                name_limited: 'Test Asteroid (2023)',
                is_potentially_hazardous_asteroid: false,
                estimated_diameter: {
                  kilometers: {
                    estimated_diameter_min: 0.5,
                    estimated_diameter_max: 1.5
                  }
                },
                close_approach_data: [
                  {
                    miss_distance: {
                      astronomical: '0.1'
                    }
                  }
                ]
              }
            ]
          }
        }
      };

      mockedAxios.create.mockReturnValue({
        get: jest.fn().mockResolvedValue(mockNEOResponse)
      } as any);

      const result = await externalDataService.syncNASAData();

      expect(result.source).toBe('NASA');
      expect(result.objectsAdded).toBeGreaterThan(0);
      expect(result.errors).toHaveLength(0);
      expect(result.timestamp).toBeInstanceOf(Date);
    });

    it('should handle NASA API errors gracefully', async () => {
      // Mock NASA API error
      mockedAxios.create.mockReturnValue({
        get: jest.fn().mockRejectedValue(new Error('API rate limit exceeded'))
      } as any);

      const result = await externalDataService.syncNASAData();

      expect(result.source).toBe('NASA');
      expect(result.objectsAdded).toBe(0);
      expect(result.objectsUpdated).toBe(0);
      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.timestamp).toBeInstanceOf(Date);
    });

    it('should handle malformed NASA API response', async () => {
      // Mock malformed response
      mockedAxios.create.mockReturnValue({
        get: jest.fn().mockResolvedValue({
          data: {
            // Missing near_earth_objects
            invalid_data: 'test'
          }
        })
      } as any);

      const result = await externalDataService.syncNASAData();

      expect(result.source).toBe('NASA');
      expect(result.objectsAdded).toBe(0);
      expect(result.errors.length).toBeGreaterThan(0);
    });

    it('should sync Mars data successfully', async () => {
      // Mock NASA API response for Mars data
      const mockMarsResponse = {
        data: {
          // Mars data would come from different endpoints
        }
      };

      mockedAxios.create.mockReturnValue({
        get: jest.fn().mockResolvedValue(mockMarsResponse)
      } as any);

      const result = await externalDataService.syncNASAData();

      expect(result.source).toBe('NASA');
      // Mars sync should add or update Mars object
      expect(result.objectsAdded + result.objectsUpdated).toBeGreaterThan(0);
    });
  });

  describe('ESA API Integration', () => {
    it('should handle ESA sync (placeholder)', async () => {
      const result = await externalDataService.syncESAData();

      expect(result.source).toBe('ESA');
      expect(result.objectsAdded).toBe(0);
      expect(result.objectsUpdated).toBe(0);
      expect(result.timestamp).toBeInstanceOf(Date);
      // ESA sync is not yet implemented, so should not have errors
      expect(result.errors).toHaveLength(0);
    });
  });

  describe('MPC API Integration', () => {
    it('should handle MPC sync (placeholder)', async () => {
      const result = await externalDataService.syncMPCData();

      expect(result.source).toBe('MPC');
      expect(result.objectsAdded).toBe(0);
      expect(result.objectsUpdated).toBe(0);
      expect(result.timestamp).toBeInstanceOf(Date);
      // MPC sync is not yet implemented, so should not have errors
      expect(result.errors).toHaveLength(0);
    });
  });

  describe('All Sources Sync', () => {
    it('should sync all data sources', async () => {
      // Mock all API responses
      mockedAxios.create.mockReturnValue({
        get: jest.fn().mockResolvedValue({
          data: {
            near_earth_objects: {
              '2023-12-01': []
            }
          }
        })
      } as any);

      const results = await externalDataService.syncAllSources();

      expect(results).toHaveLength(3);
      expect(results[0].source).toBe('NASA');
      expect(results[1].source).toBe('ESA');
      expect(results[2].source).toBe('MPC');
      
      results.forEach(result => {
        expect(result.timestamp).toBeInstanceOf(Date);
        expect(typeof result.objectsAdded).toBe('number');
        expect(typeof result.objectsUpdated).toBe('number');
        expect(Array.isArray(result.errors)).toBe(true);
      });
    });
  });

  describe('Sync History', () => {
    it('should track sync history', async () => {
      // Mock successful sync
      mockedAxios.create.mockReturnValue({
        get: jest.fn().mockResolvedValue({
          data: {
            near_earth_objects: {
              '2023-12-01': []
            }
          }
        })
      } as any);

      await externalDataService.syncNASAData();

      const lastSyncTime = externalDataService.getLastSyncTime('NASA');
      expect(lastSyncTime).toBeInstanceOf(Date);
      expect(lastSyncTime!.getTime()).toBeCloseTo(new Date().getTime(), -2); // Within 2 seconds
    });

    it('should return null for non-existent sync history', async () => {
      const lastSyncTime = externalDataService.getLastSyncTime('UNKNOWN_SOURCE');
      expect(lastSyncTime).toBeNull();
    });
  });

  describe('Sync Endpoints', () => {
    it('should trigger NASA sync via API', async () => {
      // Mock NASA API response
      mockedAxios.create.mockReturnValue({
        get: jest.fn().mockResolvedValue({
          data: {
            near_earth_objects: {
              '2023-12-01': []
            }
          }
        })
      } as any);

      const response = await request(app)
        .post('/api/sync/nasa')
        .expect(200);

      expect(response.body).toHaveProperty('source', 'NASA');
      expect(response.body).toHaveProperty('objectsAdded');
      expect(response.body).toHaveProperty('objectsUpdated');
      expect(response.body).toHaveProperty('errors');
      expect(response.body).toHaveProperty('timestamp');
    });

    it('should trigger ESA sync via API', async () => {
      const response = await request(app)
        .post('/api/sync/esa')
        .expect(200);

      expect(response.body).toHaveProperty('source', 'ESA');
      expect(response.body).toHaveProperty('timestamp');
    });

    it('should trigger MPC sync via API', async () => {
      const response = await request(app)
        .post('/api/sync/mpc')
        .expect(200);

      expect(response.body).toHaveProperty('source', 'MPC');
      expect(response.body).toHaveProperty('timestamp');
    });

    it('should trigger all sources sync via API', async () => {
      // Mock NASA API response
      mockedAxios.create.mockReturnValue({
        get: jest.fn().mockResolvedValue({
          data: {
            near_earth_objects: {
              '2023-12-01': []
            }
          }
        })
      } as any);

      const response = await request(app)
        .post('/api/sync/all')
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body).toHaveLength(3);
      
      const sources = response.body.map((result: any) => result.source);
      expect(sources).toContain('NASA');
      expect(sources).toContain('ESA');
      expect(sources).toContain('MPC');
    });

    it('should get sync status', async () => {
      const response = await request(app)
        .get('/api/sync/status')
        .expect(200);

      expect(response.body).toHaveProperty('lastSyncTimes');
      expect(response.body).toHaveProperty('autoRefreshEnabled');
      expect(response.body).toHaveProperty('refreshInterval');
      
      expect(typeof response.body.lastSyncTimes).toBe('object');
      expect(typeof response.body.autoRefreshEnabled).toBe('boolean');
      expect(typeof response.body.refreshInterval).toBe('number');
    });
  });

  describe('Error Handling', () => {
    it('should handle network timeouts', async () => {
      // Mock timeout error
      mockedAxios.create.mockReturnValue({
        get: jest.fn().mockRejectedValue(new Error('timeout of 30000ms exceeded'))
      } as any);

      const result = await externalDataService.syncNASAData();

      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors[0]).toContain('NASA sync failed');
    });

    it('should handle invalid API key', async () => {
      // Mock authentication error
      mockedAxios.create.mockReturnValue({
        get: jest.fn().mockRejectedValue(new Error('Invalid API key'))
      } as any);

      const result = await externalDataService.syncNASAData();

      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors[0]).toContain('NASA sync failed');
    });

    it('should handle individual object processing errors', async () => {
      // Mock response with invalid object data
      const mockNEOResponse = {
        data: {
          near_earth_objects: {
            '2023-12-01': [
              {
                id: '12345',
                name: 'Valid Asteroid',
                is_potentially_hazardous_asteroid: false,
                estimated_diameter: {
                  kilometers: {
                    estimated_diameter_min: 0.5,
                    estimated_diameter_max: 1.5
                  }
                },
                close_approach_data: [
                  {
                    miss_distance: {
                      astronomical: '0.1'
                    }
                  }
                ]
              },
              {
                id: 'invalid',
                // Missing required fields that would cause processing error
                name: null,
                is_potentially_hazardous_asteroid: 'invalid'
              }
            ]
          }
        }
      };

      mockedAxios.create.mockReturnValue({
        get: jest.fn().mockResolvedValue(mockNEOResponse)
      } as any);

      const result = await externalDataService.syncNASAData();

      // Should still process valid objects
      expect(result.objectsAdded).toBeGreaterThan(0);
      // But should have errors for invalid objects
      expect(result.errors.length).toBeGreaterThan(0);
    });
  });

  describe('Auto-refresh Scheduling', () => {
    it('should schedule auto-refresh', async () => {
      const interval = externalDataService.scheduleAutoRefresh(1); // 1 minute for testing
      
      expect(interval).toBeDefined();
      expect(typeof interval).toBe('object'); // NodeJS.Timeout
      
      // Clear the interval to avoid affecting other tests
      clearInterval(interval);
    });

    it('should use default interval when not specified', async () => {
      const interval = externalDataService.scheduleAutoRefresh();
      
      expect(interval).toBeDefined();
      
      // Clear the interval
      clearInterval(interval);
    });
  });
});
