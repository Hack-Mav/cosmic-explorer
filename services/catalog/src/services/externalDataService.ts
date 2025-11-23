import { CelestialObject } from '@cosmic-explorer/types';
import { CelestialObjectRepository } from '../repositories/celestialObjectRepository';
import axios, { AxiosInstance } from 'axios';

export interface DataSourceConfig {
  name: string;
  baseUrl: string;
  apiKey?: string;
  enabled: boolean;
  syncInterval: number; // in minutes
}

export interface SyncResult {
  source: string;
  objectsAdded: number;
  objectsUpdated: number;
  errors: string[];
  timestamp: Date;
}

export class ExternalDataService {
  private repository: CelestialObjectRepository;
  private nasaClient: AxiosInstance;
  private syncHistory: Map<string, Date>;

  constructor() {
    this.repository = new CelestialObjectRepository();
    this.syncHistory = new Map();

    // Initialize NASA API client
    this.nasaClient = axios.create({
      baseURL: 'https://api.nasa.gov',
      timeout: 30000,
      params: {
        api_key: process.env.NASA_API_KEY || 'DEMO_KEY'
      }
    });
  }

  /**
   * Sync data from NASA APIs
   */
  async syncNASAData(): Promise<SyncResult> {
    const result: SyncResult = {
      source: 'NASA',
      objectsAdded: 0,
      objectsUpdated: 0,
      errors: [],
      timestamp: new Date()
    };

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
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      result.errors.push(`NASA sync failed: ${errorMessage}`);
      console.error('NASA sync error:', error);
    }

    return result;
  }

  /**
   * Sync Near Earth Object data from NASA
   */
  private async syncNEOData(): Promise<SyncResult> {
    const result: SyncResult = {
      source: 'NASA NEO',
      objectsAdded: 0,
      objectsUpdated: 0,
      errors: [],
      timestamp: new Date()
    };

    try {
      // Get NEO feed for today
      const today = new Date().toISOString().split('T')[0];
      const response = await this.nasaClient.get('/neo/rest/v1/feed', {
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

    return result;
  }

  /**
   * Sync Mars data from NASA
   */
  private async syncMarsData(): Promise<SyncResult> {
    const result: SyncResult = {
      source: 'NASA Mars',
      objectsAdded: 0,
      objectsUpdated: 0,
      errors: [],
      timestamp: new Date()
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

    return result;
  }

  /**
   * Sync data from ESA (European Space Agency)
   */
  async syncESAData(): Promise<SyncResult> {
    const result: SyncResult = {
      source: 'ESA',
      objectsAdded: 0,
      objectsUpdated: 0,
      errors: [],
      timestamp: new Date()
    };

    try {
      // ESA integration would go here
      // For now, this is a placeholder
      console.log('ESA sync not yet implemented');
      this.syncHistory.set('ESA', new Date());
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      result.errors.push(`ESA sync failed: ${errorMessage}`);
    }

    return result;
  }

  /**
   * Sync data from Minor Planet Center
   */
  async syncMPCData(): Promise<SyncResult> {
    const result: SyncResult = {
      source: 'MPC',
      objectsAdded: 0,
      objectsUpdated: 0,
      errors: [],
      timestamp: new Date()
    };

    try {
      // MPC integration would go here
      // For now, this is a placeholder
      console.log('MPC sync not yet implemented');
      this.syncHistory.set('MPC', new Date());
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      result.errors.push(`MPC sync failed: ${errorMessage}`);
    }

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
          errors: result.errors.length
        });
      });
    }, intervalMinutes * 60 * 1000);
  }
}
