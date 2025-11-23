import { RedisManager } from '../config/redis';
import { CacheManager } from './cacheManager';
import { CelestialObject, ObjectType, Position } from '@cosmic-explorer/types';

interface WarmupConfig {
  enabled: boolean;
  schedule: string; // Cron expression
  batchSize: number;
  maxConcurrent: number;
  objectTypes: ObjectType[];
  priorityObjects: string[]; // High-priority object IDs
}

interface WarmupStats {
  totalObjects: number;
  warmedObjects: number;
  failedObjects: number;
  startTime: Date;
  endTime?: Date;
  duration?: number;
}

export class CacheWarmer {
  private redis: RedisManager;
  private cacheManager: CacheManager;
  private config: WarmupConfig;
  private isRunning: boolean = false;
  private currentStats: WarmupStats | null = null;

  constructor(redis: RedisManager, cacheManager: CacheManager, config: Partial<WarmupConfig> = {}) {
    this.redis = redis;
    this.cacheManager = cacheManager;
    this.config = {
      enabled: true,
      schedule: '0 */30 * * * *', // Every 30 minutes
      batchSize: 50,
      maxConcurrent: 5,
      objectTypes: ['planet', 'star', 'moon', 'asteroid'],
      priorityObjects: [
        'sun', 'moon', 'earth', 'mars', 'jupiter', 'saturn',
        'venus', 'mercury', 'uranus', 'neptune'
      ],
      ...config
    };
  }

  async startScheduledWarmup(): Promise<void> {
    if (!this.config.enabled) {
      console.log('Cache warmer is disabled');
      return;
    }

    console.log(`Starting scheduled cache warmup with schedule: ${this.config.schedule}`);
    
    // Use setInterval for simplicity (in production, use a proper cron scheduler)
    const intervalMs = this.parseCronToMs(this.config.schedule);
    
    setInterval(async () => {
      if (!this.isRunning) {
        await this.performWarmup();
      }
    }, intervalMs);
  }

  private parseCronToMs(cronExpression: string): number {
    // Simplified cron parser - in production, use a proper cron library
    if (cronExpression.includes('*/30')) {
      return 30 * 60 * 1000; // 30 minutes
    }
    if (cronExpression.includes('*/15')) {
      return 15 * 60 * 1000; // 15 minutes
    }
    if (cronExpression.includes('*/60')) {
      return 60 * 60 * 1000; // 1 hour
    }
    
    // Default to 30 minutes
    return 30 * 60 * 1000;
  }

  async performWarmup(): Promise<WarmupStats> {
    if (this.isRunning) {
      throw new Error('Cache warmup is already running');
    }

    this.isRunning = true;
    this.currentStats = {
      totalObjects: 0,
      warmedObjects: 0,
      failedObjects: 0,
      startTime: new Date()
    };

    try {
      console.log('Starting cache warmup...');
      
      // First warm up priority objects
      await this.warmupPriorityObjects();
      
      // Then warm up popular objects
      await this.warmupPopularObjects();
      
      // Finally warm up objects by type
      await this.warmupByObjectType();
      
      this.currentStats.endTime = new Date();
      this.currentStats.duration = this.currentStats.endTime.getTime() - this.currentStats.startTime.getTime();
      
      console.log(`Cache warmup completed. Warmed ${this.currentStats.warmedObjects}/${this.currentStats.totalObjects} objects in ${this.currentStats.duration}ms`);
      
      return this.currentStats;
    } catch (error) {
      console.error('Cache warmup failed:', error);
      throw error;
    } finally {
      this.isRunning = false;
    }
  }

  private async warmupPriorityObjects(): Promise<void> {
    console.log(`Warming up ${this.config.priorityObjects.length} priority objects...`);
    
    for (const objectId of this.config.priorityObjects) {
      try {
        await this.warmupObject(objectId);
        this.currentStats!.warmedObjects++;
      } catch (error) {
        console.error(`Failed to warm up priority object ${objectId}:`, error);
        this.currentStats!.failedObjects++;
      }
      
      this.currentStats!.totalObjects++;
    }
  }

  private async warmupPopularObjects(): Promise<void> {
    console.log('Warming up popular objects...');
    
    try {
      // Get most accessed objects from cache statistics
      const popularObjectIds = await this.getPopularObjectIds(100);
      
      for (const objectId of popularObjectIds) {
        try {
          await this.warmupObject(objectId);
          this.currentStats!.warmedObjects++;
        } catch (error) {
          console.error(`Failed to warm up popular object ${objectId}:`, error);
          this.currentStats!.failedObjects++;
        }
        
        this.currentStats!.totalObjects++;
      }
    } catch (error) {
      console.error('Failed to warm up popular objects:', error);
    }
  }

  private async warmupByObjectType(): Promise<void> {
    console.log(`Warming up objects by type: ${this.config.objectTypes.join(', ')}`);
    
    for (const objectType of this.config.objectTypes) {
      try {
        const objectIds = await this.getObjectIdsByType(objectType, this.config.batchSize);
        
        // Process in batches to avoid overwhelming the system
        for (let i = 0; i < objectIds.length; i += this.config.batchSize) {
          const batch = objectIds.slice(i, i + this.config.batchSize);
          
          await Promise.all(
            batch.map(async (objectId) => {
              try {
                await this.warmupObject(objectId);
                this.currentStats!.warmedObjects++;
              } catch (error) {
                console.error(`Failed to warm up object ${objectId}:`, error);
                this.currentStats!.failedObjects++;
              }
              
              this.currentStats!.totalObjects++;
            })
          );
        }
      } catch (error) {
        console.error(`Failed to warm up objects of type ${objectType}:`, error);
      }
    }
  }

  private async warmupObject(objectId: string): Promise<void> {
    // Check if already cached
    const cachedObject = await this.cacheManager.getObject(objectId);
    const cachedPosition = await this.cacheManager.getPosition(objectId);
    
    if (cachedObject && cachedPosition) {
      return; // Already cached
    }

    // Fetch object data
    const object = await this.fetchObjectData(objectId);
    if (!object) {
      throw new Error(`Object ${objectId} not found`);
    }

    // Cache the object
    await this.cacheManager.cacheObject(object);

    // Calculate and cache position
    const position = await this.calculateObjectPosition(object);
    if (position) {
      await this.cacheManager.cachePosition(position);
    }

    // Cache related data (e.g., orbital elements, physical properties)
    await this.cacheRelatedData(object);
  }

  private async fetchObjectData(objectId: string): Promise<CelestialObject | null> {
    // This would typically fetch from your database
    // For now, we'll create a mock object or fetch from external APIs
    
    try {
      // Try to get from cache first
      const cached = await this.cacheManager.getObject(objectId);
      if (cached) {
        return cached;
      }

      // Fetch from external data source or database
      // This is a placeholder implementation
      const object = await this.fetchFromExternalSource(objectId);
      
      return object;
    } catch (error) {
      console.error(`Failed to fetch object data for ${objectId}:`, error);
      return null;
    }
  }

  private async fetchFromExternalSource(objectId: string): Promise<CelestialObject | null> {
    // Placeholder for external data fetching
    // In reality, this would call your external data fetcher service
    
    // Create a mock object for demonstration
    const mockObject: CelestialObject = {
      id: objectId,
      name: objectId.charAt(0).toUpperCase() + objectId.slice(1),
      alternativeNames: [],
      type: 'planet', // Default type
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
        discoveredBy: 'Unknown',
        discoveryDate: new Date('1900-01-01'),
        relatedMissions: []
      },
      visualizationData: {
        thumbnailUrl: `/api/images/${objectId}/thumbnail`,
        modelUrl: undefined,
        textureUrls: [],
        color: '#4169E1',
        brightness: 1.0
      },
      lastUpdated: new Date()
    };
    
    return mockObject;
  }

  private async calculateObjectPosition(object: CelestialObject): Promise<Position | null> {
    try {
      // Import PositionCalculator dynamically to avoid circular dependencies
      const { PositionCalculator } = await import('./positionCalculator');
      return PositionCalculator.calculatePosition(object);
    } catch (error) {
      console.error(`Failed to calculate position for ${object.id}:`, error);
      return null;
    }
  }

  private async cacheRelatedData(object: CelestialObject): Promise<void> {
    // Cache additional related data that might be frequently accessed
    
    // Cache orbital elements if available
    if (object.orbitalData) {
      const orbitalKey = `orbital:${object.id}`;
      await this.redis.set(orbitalKey, object.orbitalData, 3600); // 1 hour TTL
    }
    
    // Cache physical properties if available
    if (object.physicalProperties) {
      const physicalKey = `physical:${object.id}`;
      await this.redis.set(physicalKey, object.physicalProperties, 3600); // 1 hour TTL
    }
    
    // Cache visualization data
    if (object.visualizationData) {
      const vizKey = `visualization:${object.id}`;
      await this.redis.set(vizKey, object.visualizationData, 7200); // 2 hours TTL
    }
  }

  private async getPopularObjectIds(limit: number): Promise<string[]> {
    try {
      // Get cache statistics to find most accessed objects
      const stats = await this.cacheManager.getDetailedStats();
      
      // For simplicity, return some known popular objects
      // In reality, this would analyze actual access patterns
      const popularObjects = [
        'sun', 'moon', 'earth', 'mars', 'jupiter', 'saturn',
        'venus', 'mercury', 'uranus', 'neptune', 'pluto',
        'alpha-centauri', 'sirius', 'betelgeuse', 'rigel'
      ];
      
      return popularObjects.slice(0, limit);
    } catch (error) {
      console.error('Failed to get popular object IDs:', error);
      return [];
    }
  }

  private async getObjectIdsByType(objectType: ObjectType, limit: number): Promise<string[]> {
    try {
      // This would typically query your database for objects of the given type
      // For now, return mock object IDs
      
      const mockObjects: Record<ObjectType, string[]> = {
        'planet': ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'],
        'star': ['sun', 'alpha-centauri', 'sirius', 'betelgeuse', 'rigel', 'vega', 'altair'],
        'moon': ['moon', 'phobos', 'deimos', 'io', 'europa', 'ganymede', 'callisto', 'titan'],
        'asteroid': ['ceres', 'pallas', 'juno', 'vesta', 'eros', 'ida', 'gaspra', 'mathilde'],
        'galaxy': ['andromeda', 'whirlpool', 'sombrero', 'pinwheel', 'triangulum'],
        'nebula': ['orion', 'crab', 'eagle', 'horsehead', 'ring', 'helix'],
        'comet': ['halley', 'hale-bopp', 'hyakutake', 'encke', 'swift-tuttle'],
        'black_hole': ['sagittarius-a', 'm87', 'cygnus-x1'],
        'quasar': ['3c273', 'pks2126-158', 'qso-b0927+2929'],
        'dwarf_planet': ['pluto', 'eris', 'makemake', 'haumea', 'ceres']
      };
      
      const objects = mockObjects[objectType] || [];
      return objects.slice(0, limit);
    } catch (error) {
      console.error(`Failed to get object IDs for type ${objectType}:`, error);
      return [];
    }
  }

  // Public API methods
  async forceWarmup(objectIds?: string[]): Promise<WarmupStats> {
    if (objectIds) {
      // Warm up specific objects
      this.isRunning = true;
      this.currentStats = {
        totalObjects: objectIds.length,
        warmedObjects: 0,
        failedObjects: 0,
        startTime: new Date()
      };

      try {
        for (const objectId of objectIds) {
          try {
            await this.warmupObject(objectId);
            this.currentStats.warmedObjects++;
          } catch (error) {
            console.error(`Failed to warm up object ${objectId}:`, error);
            this.currentStats.failedObjects++;
          }
        }

        this.currentStats.endTime = new Date();
        this.currentStats.duration = this.currentStats.endTime.getTime() - this.currentStats.startTime.getTime();
        
        return this.currentStats;
      } finally {
        this.isRunning = false;
      }
    } else {
      // Perform full warmup
      return await this.performWarmup();
    }
  }

  getCurrentStats(): WarmupStats | null {
    return this.currentStats;
  }

  isWarmupRunning(): boolean {
    return this.isRunning;
  }

  async updateConfig(newConfig: Partial<WarmupConfig>): Promise<void> {
    this.config = { ...this.config, ...newConfig };
    console.log('Cache warmer configuration updated:', this.config);
  }

  // Graceful shutdown
  async shutdown(): Promise<void> {
    console.log('Shutting down cache warmer...');
    
    // Wait for current warmup to complete if running
    if (this.isRunning) {
      console.log('Waiting for current warmup to complete...');
      while (this.isRunning) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }
    
    console.log('Cache warmer shutdown complete');
  }
}
