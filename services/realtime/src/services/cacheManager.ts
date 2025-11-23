import { RedisManager } from '../config/redis';
import { CelestialObject, Position, ObjectType } from '@cosmic-explorer/types';

interface CacheConfig {
  positionTTL: number; // in seconds
  objectTTL: number; // in seconds
  subscriptionTTL: number; // in seconds
  maxCacheSize: number; // maximum number of cached items
  cleanupInterval: number; // in seconds
}

interface CacheStats {
  totalKeys: number;
  hitRate: number;
  missRate: number;
  memoryUsage: number;
  lastCleanup: Date;
}

interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl: number;
  accessCount: number;
  lastAccessed: number;
}

export class CacheManager {
  private redis: RedisManager;
  private config: CacheConfig;
  private stats: CacheStats;
  private cleanupTimer?: NodeJS.Timeout;
  private accessCounters: Map<string, number> = new Map();

  constructor(redis: RedisManager, config: Partial<CacheConfig> = {}) {
    this.redis = redis;
    this.config = {
      positionTTL: 300, // 5 minutes
      objectTTL: 3600, // 1 hour
      subscriptionTTL: 1800, // 30 minutes
      maxCacheSize: 10000,
      cleanupInterval: 300, // 5 minutes
      ...config
    };

    this.stats = {
      totalKeys: 0,
      hitRate: 0,
      missRate: 0,
      memoryUsage: 0,
      lastCleanup: new Date()
    };

    this.startCleanupTimer();
  }

  // Position caching
  async cachePosition(position: Position, customTTL?: number): Promise<void> {
    const key = `position:${position.objectId}`;
    const ttl = customTTL || this.config.positionTTL;
    
    // Add metadata for cache management
    const cacheEntry: CacheEntry<Position> = {
      data: position,
      timestamp: Date.now(),
      ttl,
      accessCount: 0,
      lastAccessed: Date.now()
    };

    await this.redis.set(key, cacheEntry, ttl);
    await this.updateAccessCount(key);
  }

  async getPosition(objectId: string): Promise<Position | null> {
    const key = `position:${objectId}`;
    const entry = await this.redis.get<CacheEntry<Position>>(key);
    
    if (!entry) {
      await this.recordMiss(key);
      return null;
    }

    // Update access statistics
    entry.accessCount++;
    entry.lastAccessed = Date.now();
    await this.redis.set(key, entry, entry.ttl);
    await this.updateAccessCount(key);
    await this.recordHit(key);

    return entry.data;
  }

  async invalidatePosition(objectId: string): Promise<void> {
    const key = `position:${objectId}`;
    await this.redis.del(key);
    await this.accessCounters.delete(key);
  }

  // Object caching
  async cacheObject(object: CelestialObject, customTTL?: number): Promise<void> {
    const key = `object:${object.id}`;
    const ttl = customTTL || this.config.objectTTL;
    
    const cacheEntry: CacheEntry<CelestialObject> = {
      data: object,
      timestamp: Date.now(),
      ttl,
      accessCount: 0,
      lastAccessed: Date.now()
    };

    await this.redis.set(key, cacheEntry, ttl);
    await this.updateAccessCount(key);
  }

  async getObject(objectId: string): Promise<CelestialObject | null> {
    const key = `object:${objectId}`;
    const entry = await this.redis.get<CacheEntry<CelestialObject>>(key);
    
    if (!entry) {
      await this.recordMiss(key);
      return null;
    }

    entry.accessCount++;
    entry.lastAccessed = Date.now();
    await this.redis.set(key, entry, entry.ttl);
    await this.updateAccessCount(key);
    await this.recordHit(key);

    return entry.data;
  }

  async invalidateObject(objectId: string): Promise<void> {
    const key = `object:${objectId}`;
    await this.redis.del(key);
    await this.accessCounters.delete(key);
  }

  // Subscription caching
  async cacheSubscription(socketId: string, objectIds: string[], customTTL?: number): Promise<void> {
    const key = `subscription:${socketId}`;
    const ttl = customTTL || this.config.subscriptionTTL;
    
    const cacheEntry: CacheEntry<string[]> = {
      data: objectIds,
      timestamp: Date.now(),
      ttl,
      accessCount: 0,
      lastAccessed: Date.now()
    };

    await this.redis.set(key, cacheEntry, ttl);
  }

  async getSubscription(socketId: string): Promise<string[] | null> {
    const key = `subscription:${socketId}`;
    const entry = await this.redis.get<CacheEntry<string[]>>(key);
    
    if (!entry) {
      return null;
    }

    entry.accessCount++;
    entry.lastAccessed = Date.now();
    await this.redis.set(key, entry, entry.ttl);

    return entry.data;
  }

  async invalidateSubscription(socketId: string): Promise<void> {
    const key = `subscription:${socketId}`;
    await this.redis.del(key);
  }

  // Batch operations
  async cacheMultiplePositions(positions: Position[]): Promise<void> {
    const pipeline = this.redis.getClient().multi();
    
    for (const position of positions) {
      const key = `position:${position.objectId}`;
      const cacheEntry: CacheEntry<Position> = {
        data: position,
        timestamp: Date.now(),
        ttl: this.config.positionTTL,
        accessCount: 0,
        lastAccessed: Date.now()
      };
      
      pipeline.setEx(key, this.config.positionTTL, JSON.stringify(cacheEntry));
    }
    
    await pipeline.exec();
  }

  async getMultiplePositions(objectIds: string[]): Promise<Map<string, Position | null>> {
    const results = new Map<string, Position | null>();
    
    for (const objectId of objectIds) {
      const position = await this.getPosition(objectId);
      results.set(objectId, position);
    }
    
    return results;
  }

  // Cache invalidation strategies
  async invalidateByObjectType(objectType: ObjectType): Promise<void> {
    const pattern = `object:*`;
    const keys = await this.redis.keys(pattern);
    
    for (const key of keys) {
      const entry = await this.redis.get<CacheEntry<CelestialObject>>(key);
      if (entry && entry.data.type === objectType) {
        await this.redis.del(key);
        await this.accessCounters.delete(key);
      }
    }
  }

  async invalidateExpiredPositions(): Promise<number> {
    const pattern = `position:*`;
    const keys = await this.redis.keys(pattern);
    let invalidatedCount = 0;
    
    for (const key of keys) {
      const entry = await this.redis.get<CacheEntry<Position>>(key);
      if (entry) {
        const age = Date.now() - entry.timestamp;
        if (age > entry.ttl * 1000) {
          await this.redis.del(key);
          await this.accessCounters.delete(key);
          invalidatedCount++;
        }
      }
    }
    
    return invalidatedCount;
  }

  async invalidateLeastRecentlyUsed(count: number = 100): Promise<number> {
    const pattern = `*`;
    const keys = await this.redis.keys(pattern);
    const entries: Array<{ key: string; entry: CacheEntry<any> }> = [];
    
    for (const key of keys) {
      const entry = await this.redis.get<CacheEntry<any>>(key);
      if (entry) {
        entries.push({ key, entry });
      }
    }
    
    // Sort by last accessed time (oldest first)
    entries.sort((a, b) => a.entry.lastAccessed - b.entry.lastAccessed);
    
    // Remove the oldest entries
    const toRemove = entries.slice(0, count);
    for (const { key } of toRemove) {
      await this.redis.del(key);
      await this.accessCounters.delete(key);
    }
    
    return toRemove.length;
  }

  // Cache warming
  async warmCacheForObjects(objectIds: string[]): Promise<void> {
    console.log(`Warming cache for ${objectIds.length} objects...`);
    
    for (const objectId of objectIds) {
      try {
        // Check if object is already cached
        const cachedObject = await this.getObject(objectId);
        if (cachedObject) {
          continue;
        }

        // Fetch object data (this would typically come from a database)
        // For now, we'll create a placeholder
        const object = await this.fetchObjectFromDatabase(objectId);
        if (object) {
          await this.cacheObject(object);
          
          // Also cache current position
          const position = await this.calculatePosition(object);
          if (position) {
            await this.cachePosition(position);
          }
        }
      } catch (error) {
        console.error(`Failed to warm cache for object ${objectId}:`, error);
      }
    }
    
    console.log('Cache warming completed');
  }

  async warmCacheForPopularObjects(limit: number = 50): Promise<void> {
    // Get most frequently accessed objects
    const popularObjects = await this.getMostAccessedObjects(limit);
    await this.warmCacheForObjects(popularObjects);
  }

  private async getMostAccessedObjects(limit: number): Promise<string[]> {
    // Sort access counters by count (descending)
    const sortedEntries = Array.from(this.accessCounters.entries())
      .sort(([, a], [, b]) => b - a)
      .slice(0, limit);
    
    return sortedEntries
      .map(([key]) => {
        // Extract object ID from key (remove prefix)
        if (key.startsWith('position:')) {
          return key.replace('position:', '');
        }
        if (key.startsWith('object:')) {
          return key.replace('object:', '');
        }
        return null;
      })
      .filter((id): id is string => id !== null);
  }

  // Cache statistics and monitoring
  async getCacheStats(): Promise<CacheStats> {
    const keys = await this.redis.keys('*');
    this.stats.totalKeys = keys.length;
    
    // Calculate hit/miss rates
    const totalRequests = this.stats.hitRate + this.stats.missRate;
    if (totalRequests > 0) {
      this.stats.hitRate = (this.stats.hitRate / totalRequests) * 100;
      this.stats.missRate = (this.stats.missRate / totalRequests) * 100;
    }
    
    return { ...this.stats };
  }

  async getDetailedStats(): Promise<{
    positions: { cached: number; expired: number };
    objects: { cached: number; expired: number };
    subscriptions: { cached: number; expired: number };
    memory: { used: number; available: number };
  }> {
    const positionKeys = await this.redis.keys('position:*');
    const objectKeys = await this.redis.keys('object:*');
    const subscriptionKeys = await this.redis.keys('subscription:*');
    
    const now = Date.now();
    let expiredPositions = 0;
    let expiredObjects = 0;
    let expiredSubscriptions = 0;
    
    // Check for expired entries
    for (const key of positionKeys) {
      const entry = await this.redis.get<CacheEntry<any>>(key);
      if (entry && (now - entry.timestamp) > entry.ttl * 1000) {
        expiredPositions++;
      }
    }
    
    for (const key of objectKeys) {
      const entry = await this.redis.get<CacheEntry<any>>(key);
      if (entry && (now - entry.timestamp) > entry.ttl * 1000) {
        expiredObjects++;
      }
    }
    
    for (const key of subscriptionKeys) {
      const entry = await this.redis.get<CacheEntry<any>>(key);
      if (entry && (now - entry.timestamp) > entry.ttl * 1000) {
        expiredSubscriptions++;
      }
    }
    
    return {
      positions: {
        cached: positionKeys.length,
        expired: expiredPositions
      },
      objects: {
        cached: objectKeys.length,
        expired: expiredObjects
      },
      subscriptions: {
        cached: subscriptionKeys.length,
        expired: expiredSubscriptions
      },
      memory: {
        used: positionKeys.length + objectKeys.length + subscriptionKeys.length,
        available: this.config.maxCacheSize - (positionKeys.length + objectKeys.length + subscriptionKeys.length)
      }
    };
  }

  // Cleanup and maintenance
  private startCleanupTimer(): void {
    this.cleanupTimer = setInterval(async () => {
      await this.performCleanup();
    }, this.config.cleanupInterval * 1000);
  }

  private async performCleanup(): Promise<void> {
    console.log('Performing cache cleanup...');
    
    try {
      // Remove expired entries
      const expiredCount = await this.invalidateExpiredPositions();
      
      // Remove least recently used entries if cache is full
      const stats = await this.getDetailedStats();
      const totalEntries = stats.positions.cached + stats.objects.cached + stats.subscriptions.cached;
      
      if (totalEntries > this.config.maxCacheSize) {
        const toRemove = totalEntries - this.config.maxCacheSize;
        await this.invalidateLeastRecentlyUsed(toRemove);
      }
      
      this.stats.lastCleanup = new Date();
      
      console.log(`Cache cleanup completed. Removed ${expiredCount} expired entries.`);
    } catch (error) {
      console.error('Cache cleanup failed:', error);
    }
  }

  private async updateAccessCount(key: string): Promise<void> {
    const currentCount = this.accessCounters.get(key) || 0;
    this.accessCounters.set(key, currentCount + 1);
  }

  private async recordHit(key: string): Promise<void> {
    // This would typically update hit statistics
    // For simplicity, we'll just increment a counter
    const hitKey = `stats:hits:${key}`;
    await this.redis.increment(hitKey);
  }

  private async recordMiss(key: string): Promise<void> {
    // This would typically update miss statistics
    const missKey = `stats:misses:${key}`;
    await this.redis.increment(missKey);
  }

  // Helper methods (these would typically interact with a database)
  private async fetchObjectFromDatabase(objectId: string): Promise<CelestialObject | null> {
    // Placeholder implementation - in reality, this would fetch from your database
    return null;
  }

  private async calculatePosition(object: CelestialObject): Promise<Position | null> {
    // Placeholder implementation - in reality, this would calculate the current position
    return null;
  }

  // Graceful shutdown
  async shutdown(): Promise<void> {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer);
      this.cleanupTimer = undefined;
    }
    
    await this.performCleanup();
    console.log('Cache manager shutdown complete');
  }
}
