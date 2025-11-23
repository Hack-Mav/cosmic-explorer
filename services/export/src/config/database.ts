import neo4j, { Driver, Session } from 'neo4j-driver';
import { createClient, RedisClientType } from 'redis';

export class DatabaseConfig {
  private static neo4jDriver: Driver;
  private static redisClient: RedisClientType;

  static async initializeNeo4j(): Promise<void> {
    const uri = process.env.NEO4J_URI || 'bolt://localhost:7687';
    const username = process.env.NEO4J_USERNAME || 'neo4j';
    const password = process.env.NEO4J_PASSWORD || 'password';

    this.neo4jDriver = neo4j.driver(uri, neo4j.auth.basic(username, password));

    // Test connection
    const session = this.neo4jDriver.session();
    try {
      await session.run('RETURN 1');
      console.log('Neo4j connection established');
    } catch (error) {
      console.error('Failed to connect to Neo4j:', error);
      throw error;
    } finally {
      await session.close();
    }
  }

  static async initializeRedis(): Promise<void> {
    const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
    
    this.redisClient = createClient({ url: redisUrl });
    
    this.redisClient.on('error', (err) => {
      console.error('Redis Client Error:', err);
    });

    await this.redisClient.connect();
    console.log('Redis connection established');
  }

  static getNeo4jSession(): Session {
    if (!this.neo4jDriver) {
      throw new Error('Neo4j driver not initialized');
    }
    return this.neo4jDriver.session();
  }

  static getRedisClient(): RedisClientType {
    if (!this.redisClient) {
      throw new Error('Redis client not initialized');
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