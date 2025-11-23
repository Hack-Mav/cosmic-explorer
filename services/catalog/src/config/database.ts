import neo4j, { Driver } from 'neo4j-driver';
import { createClient } from 'redis';

export class DatabaseConfig {
  private static neo4jDriver: Driver;
  private static redisClient: ReturnType<typeof createClient>;

  static async initializeNeo4j(): Promise<Driver> {
    if (!this.neo4jDriver) {
      const uri = process.env.NEO4J_URI || 'bolt://localhost:7687';
      const username = process.env.NEO4J_USERNAME || 'neo4j';
      const password = process.env.NEO4J_PASSWORD || 'password';

      this.neo4jDriver = neo4j.driver(uri, neo4j.auth.basic(username, password), {
        encrypted: false,
        trust: 'TRUST_ALL_CERTIFICATES'
      });
      
      // Test connection with retry
      const maxRetries = 5;
      const retryDelay = 2000; // 2 seconds
      
      for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
          await this.neo4jDriver.verifyConnectivity();
          console.log('Neo4j connection established');
          break;
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : String(error);
          console.log(`Neo4j connection attempt ${attempt}/${maxRetries} failed:`, errorMessage);
          if (attempt === maxRetries) {
            throw error;
          }
          await new Promise(resolve => setTimeout(resolve, retryDelay));
        }
      }
    }
    return this.neo4jDriver;
  }

  static async initializeRedis(): Promise<ReturnType<typeof createClient>> {
    if (!this.redisClient) {
      const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
      
      this.redisClient = createClient({
        url: redisUrl
      });

      this.redisClient.on('error', (err) => {
        console.error('Redis Client Error:', err);
      });

      await this.redisClient.connect();
      console.log('Redis connection established');
    }
    return this.redisClient;
  }

  static getNeo4jDriver(): Driver {
    if (!this.neo4jDriver) {
      throw new Error('Neo4j driver not initialized. Call initializeNeo4j() first.');
    }
    return this.neo4jDriver;
  }

  static getRedisClient(): ReturnType<typeof createClient> {
    if (!this.redisClient) {
      throw new Error('Redis client not initialized. Call initializeRedis() first.');
    }
    return this.redisClient;
  }

  static async closeConnections(): Promise<void> {
    if (this.neo4jDriver) {
      await this.neo4jDriver.close();
    }
    if (this.redisClient) {
      await this.redisClient.quit();
    }
  }
}
