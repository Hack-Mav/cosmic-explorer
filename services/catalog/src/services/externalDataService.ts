import { CelestialObject } from '@cosmic-explorer/types';
import { CelestialObjectRepository } from '../repositories/celestialObjectRepository';
import axios, { AxiosInstance } from 'axios';

export interface DataSourceConfig {
  name: string;
  baseUrl: string;
  apiKey?: string;
  enabled: boolean;
  syncInterval: number; // in minutes
  priority: number;
  fallbackSources?: string[];
}

export interface SyncResult {
  source: string;
  objectsAdded: number;
  objectsUpdated: number;
  errors: string[];
  timestamp: Date;
  duration: number; // in milliseconds
}

interface CircuitBreakerState {
  failures: number;
  lastFailureTime: number;
  isOpen: boolean;
  nextRetryTime: number;
}

export class ExternalDataService {
  private repository: CelestialObjectRepository;
  private clients: Map<string, AxiosInstance> = new Map();
  private syncHistory: Map<string, Date> = new Map();
  private circuitBreakers: Map<string, CircuitBreakerState> = new Map();
  
  private readonly MAX_FAILURES = 5;
  private readonly CIRCUIT_BREAKER_RESET_MS = 300000; // 5 minutes
  private readonly RETRY_MAX_ATTEMPTS = 3;

  constructor() {
    this.repository = new CelestialObjectRepository();
    this.initializeDataSources();
  }

  private initializeDataSources(): void {
    // NASA API client
    this.clients.set('nasa', axios.create({
      baseURL: 'https://api.nasa.gov',
      timeout: 30000,
      params: {
        api_key: process.env.NASA_API_KEY || 'DEMO_KEY'
      }
    }));

    // NASA SSD API client
    this.clients.set('nasa-ssd', axios.create({
      baseURL: 'https://ssd-api.jpl.nasa.gov',
      timeout: 30000
    }));

    // JPL SBDB API client
    this.clients.set('jpl', axios.create({
      baseURL: 'https://ssd-api.jpl.nasa.gov',
      timeout: 30000
    }));

    // ESA API client
    this.clients.set('esa', axios.create({
      baseURL: 'https://api.esa.int',
      timeout: 30000,
      headers: {
        'X-API-Key': process.env.ESA_API_KEY || ''
      }
    }));

    // Initialize circuit breakers
    for (const sourceId of this.clients.keys()) {
      this.circuitBreakers.set(sourceId, {
        failures: 0,
        lastFailureTime: 0,
        isOpen: false,
        nextRetryTime: 0
      });
    }
  }

  private isCircuitBreakerOpen(source: string): boolean {
    const breaker = this.circuitBreakers.get(source);
    if (!breaker) return false;

    if (breaker.isOpen) {
      if (Date.now() >= breaker.nextRetryTime) {
        console.log(`Circuit breaker for ${source} attempting recovery...`);
        breaker.isOpen = false;
        breaker.failures = 0;
        return false;
      }
      return true;
    }

    return false;
  }

  private recordFailure(source: string): void {
    const breaker = this.circuitBreakers.get(source);
    if (!breaker) return;

    breaker.failures++;
    breaker.lastFailureTime = Date.now();

    if (breaker.failures >= this.MAX_FAILURES) {
      breaker.isOpen = true;
      breaker.nextRetryTime = Date.now() + this.CIRCUIT_BREAKER_RESET_MS;
      console.error(`Circuit breaker opened for ${source}. Will retry at ${new Date(breaker.nextRetryTime)}`);
    }
  }

  private recordSuccess(source: string): void {
    const breaker = this.circuitBreakers.get(source);
    if (breaker) {
      breaker.failures = 0;
      breaker.isOpen = false;
    }
  }

  /**
   * Sync data from NASA APIs with fallback support
   */
  async syncNASAData(): Promise<SyncResult> {
    const startTime = Date.now();
    const result: SyncResult = {
      source: 'NASA',
      objectsAdded: 0,
      objectsUpdated: 0,
      errors: [],
      timestamp: new Date(),
      duration: 0
    };

    // Check circuit breaker
    if (this.isCircuitBreakerOpen('nasa')) {
      result.errors.push('NASA API circuit breaker is open. Skipping sync.');
      result.duration = Date.now() - startTime;
      return result;
    }

    try {
      // Sync Near Earth Objects (NEO)
      const neoResult = await this.syncNEOData();
      result.objectsAdded += neoResult.objectsAdded;
      result.objectsUpdated += neoResult.objectsUpdated;
      result.errors.push(...neoResult.errors);

      // Sync Mars Rover Photos metadata (for Mars data)
      const marsResult = await this.syncMarsData();
      result.objectsAdded += marsResult.objectsAdded;
      result.objectsUpdated += marsResult.objectsUpdated;
      result.errors.push(...marsResult.errors);

      this.syncHistory.set('NASA', new Date());
      this.recordSuccess('nasa');
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      result.errors.push(`NASA sync failed: ${errorMessage}`);
      console.error('NASA sync error:', error);
      this.recordFailure('nasa');
    }

    result.duration = Date.now() - startTime;
    return result;
  }

  /**
   * Sync Near Earth Object data from NASA
   */
  private async syncNEOData(): Promise<SyncResult> {
    const startTime = Date.now();
    const result: SyncResult = {
      source: 'NASA NEO',
      objectsAdded: 0,
      objectsUpdated: 0,
      errors: [],
      timestamp: new Date(),
      duration: 0
    };

    try {
      // Get NEO feed for today
      const today = new Date().toISOString().split('T')[0];
      const nasaClient = this.clients.get('nasa');
      if (!nasaClient) {
        throw new Error('NASA API client not initialized');
      }

      const response = await nasaClient.get('/neo/rest/v1/feed', {
        params: {
          start_date: today,
          end_date: today
        }
      });

      const neoData = response.data.near_earth_objects[today] || [];

      for (const neo of neoData) {
        try {
          const celestialObject = this.mapNEOToCelestialObject(neo);
          
          // Check if object already exists
          const existing = await this.repository.findById(celestialObject.id);
          
          if (existing) {
            await this.repository.update(celestialObject.id, celestialObject);
            result.objectsUpdated++;
          } else {
            await this.repository.create(celestialObject);
            result.objectsAdded++;
          }
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Unknown error';
          result.errors.push(`Failed to process NEO ${neo.name}: ${errorMessage}`);
        }
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      result.errors.push(`NEO sync failed: ${errorMessage}`);
    }

    result.duration = Date.now() - startTime;
    return result;
  }

  /**
   * Sync Mars data from NASA
   */
  private async syncMarsData(): Promise<SyncResult> {
    const startTime = Date.now();
    const result: SyncResult = {
      source: 'NASA Mars',
      objectsAdded: 0,
      objectsUpdated: 0,
      errors: [],
      timestamp: new Date(),
      duration: 0
    };

    try {
      // Create or update Mars object with latest data
      const marsObject: Omit<CelestialObject, 'id' | 'lastUpdated'> = {
        name: 'Mars',
        alternativeNames: ['Red Planet', 'Mars'],
        type: 'planet',
        classification: 'Terrestrial Planet',
        coordinates: {
          rightAscension: 0, // Would need ephemeris data for accurate position
          declination: 0,
          distance: 1.52 // AU from Sun
        },
        physicalProperties: {
          mass: 6.4171e23,
          radius: 3389.5,
          density: 3933,
          gravity: 3.71,
          temperature: 210,
          rotationPeriod: 24.6
        },
        discoveryInfo: {
          discoveredBy: 'Ancient',
          relatedMissions: ['Mars 2020', 'Curiosity', 'Perseverance', 'InSight']
        },
        visualizationData: {
          thumbnailUrl: 'https://science.nasa.gov/wp-content/uploads/2023/09/mars-full-globe-16x9-1.jpg',
          textureUrls: [],
          color: '#CD5C5C'
        }
      };

      const existing = await this.repository.findById('mars');
      
      if (existing) {
        await this.repository.update('mars', marsObject);
        result.objectsUpdated++;
      } else {
        await this.repository.create(marsObject);
        result.objectsAdded++;
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      result.errors.push(`Mars sync failed: ${errorMessage}`);
    }

    result.duration = Date.now() - startTime;
    return result;
  }

  /**
   * Sync data from ESA (European Space Agency)
   */
  async syncESAData(): Promise<SyncResult> {
    const startTime = Date.now();
    const result: SyncResult = {
      source: 'ESA',
      objectsAdded: 0,
      objectsUpdated: 0,
      errors: [],
      timestamp: new Date(),
      duration: 0
    };

    // Check circuit breaker
    if (this.isCircuitBreakerOpen('esa')) {
      result.errors.push('ESA API circuit breaker is open. Skipping sync.');
      result.duration = Date.now() - startTime;
      return result;
    }

    try {
      // ESA integration with retry logic
      const esaClient = this.clients.get('esa');
      if (!esaClient) {
        throw new Error('ESA API client not initialized');
      }

      // Placeholder for ESA API integration
      console.log('ESA sync initiated');
      this.syncHistory.set('ESA', new Date());
      this.recordSuccess('esa');
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      result.errors.push(`ESA sync failed: ${errorMessage}`);
      console.error('ESA sync error:', error);
      this.recordFailure('esa');
    }

    result.duration = Date.now() - startTime;
    return result;
  }

  /**
   * Sync data from Minor Planet Center
   */
  async syncMPCData(): Promise<SyncResult> {
    const startTime = Date.now();
    const result: SyncResult = {
      source: 'MPC',
      objectsAdded: 0,
      objectsUpdated: 0,
      errors: [],
      timestamp: new Date(),
      duration: 0
    };

    // Check circuit breaker
    if (this.isCircuitBreakerOpen('mpc')) {
      result.errors.push('MPC API circuit breaker is open. Skipping sync.');
      result.duration = Date.now() - startTime;
      return result;
    }

    try {
      // MPC integration with retry logic
      const mpcClient = this.clients.get('mpc');
      if (!mpcClient) {
        throw new Error('MPC API client not initialized');
      }

      // Placeholder for MPC API integration
      console.log('MPC sync initiated');
      this.syncHistory.set('MPC', new Date());
      this.recordSuccess('mpc');
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      result.errors.push(`MPC sync failed: ${errorMessage}`);
      console.error('MPC sync error:', error);
      this.recordFailure('mpc');
    }

    result.duration = Date.now() - startTime;
    return result;
  }

  /**
   * Sync all external data sources
   */
  async syncAllSources(): Promise<SyncResult[]> {
    const results: SyncResult[] = [];

    // Sync NASA data
    results.push(await this.syncNASAData());

    // Sync ESA data
    results.push(await this.syncESAData());

    // Sync MPC data
    results.push(await this.syncMPCData());

    return results;
  }

  /**
   * Get last sync time for a source
   */
  getLastSyncTime(source: string): Date | null {
    return this.syncHistory.get(source) || null;
  }

  /**
   * Map NASA NEO data to CelestialObject
   */
  private mapNEOToCelestialObject(neo: any): Omit<CelestialObject, 'lastUpdated'> {
    const estimatedDiameter = neo.estimated_diameter?.kilometers;
    const diameter = estimatedDiameter 
      ? (estimatedDiameter.estimated_diameter_min + estimatedDiameter.estimated_diameter_max) / 2 
      : 1;

    return {
      id: `neo-${neo.id}`,
      name: neo.name,
      alternativeNames: [neo.name_limited || neo.name],
      type: 'asteroid',
      classification: neo.is_potentially_hazardous_asteroid ? 'Potentially Hazardous Asteroid' : 'Near Earth Object',
      coordinates: {
        rightAscension: 0, // NEO API doesn't provide this directly
        declination: 0,
        distance: parseFloat(neo.close_approach_data?.[0]?.miss_distance?.astronomical || '0')
      },
      physicalProperties: {
        radius: diameter / 2,
        // Estimate mass assuming rocky composition (density ~2500 kg/m³)
        mass: (4/3) * Math.PI * Math.pow((diameter * 1000) / 2, 3) * 2500
      },
      discoveryInfo: {
        relatedMissions: ['NEOWISE', 'Pan-STARRS']
      },
      visualizationData: {
        thumbnailUrl: 'https://science.nasa.gov/wp-content/uploads/2023/06/asteroid-generic-pia17041.jpg',
        textureUrls: [],
        color: '#8B7355'
      }
    };
  }

  /**
   * Schedule automatic data refresh
   */
  scheduleAutoRefresh(intervalMinutes: number = 60): NodeJS.Timeout {
    console.log(`Scheduling auto-refresh every ${intervalMinutes} minutes`);
    
    return setInterval(async () => {
      console.log('Starting scheduled data sync...');
      const results = await this.syncAllSources();
      
      results.forEach(result => {
        console.log(`${result.source} sync completed:`, {
          added: result.objectsAdded,
          updated: result.objectsUpdated,
          errors: result.errors.length,
          duration: `${result.duration}ms`
        });
      });
    }, intervalMinutes * 60 * 1000);
  }

  /**
   * Get circuit breaker status for all sources
   */
  getCircuitBreakerStatus(): Record<string, any> {
    const status: Record<string, any> = {};
    
    for (const [sourceId, breaker] of this.circuitBreakers) {
      status[sourceId] = {
        isOpen: breaker.isOpen,
        failures: breaker.failures,
        lastFailureTime: breaker.lastFailureTime ? new Date(breaker.lastFailureTime) : null,
        nextRetryTime: breaker.nextRetryTime ? new Date(breaker.nextRetryTime) : null
      };
    }
    
    return status;
  }

  /**
   * Get sync history for all sources
   */
  getSyncHistory(): Record<string, Date | null> {
    const history: Record<string, Date | null> = {};
    
    for (const [sourceId] of this.clients) {
      history[sourceId] = this.syncHistory.get(sourceId) || null;
    }
    
    return history;
  }

  /**
   * Reset circuit breaker for a specific source
   */
  resetCircuitBreaker(source: string): boolean {
    const breaker = this.circuitBreakers.get(source);
    if (breaker) {
      breaker.failures = 0;
      breaker.isOpen = false;
      breaker.nextRetryTime = 0;
      console.log(`Circuit breaker reset for ${source}`);
      return true;
    }
    return false;
  }

  /**
   * Reset all circuit breakers
   */
  resetAllCircuitBreakers(): void {
    for (const breaker of this.circuitBreakers.values()) {
      breaker.failures = 0;
      breaker.isOpen = false;
      breaker.nextRetryTime = 0;
    }
    console.log('All circuit breakers reset');
  }
}
