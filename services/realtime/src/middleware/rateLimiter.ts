import { RedisManager } from '../config/redis';

interface RateLimitConfig {
  windowMs: number;
  maxRequests: number;
  keyGenerator?: (socket: any) => string;
}

export class RateLimiter {
  private redis: RedisManager;
  private config: RateLimitConfig;

  constructor(config: RateLimitConfig, redis: RedisManager) {
    this.config = config;
    this.redis = redis;
  }

  async isAllowed(socket: any): Promise<{ allowed: boolean; remaining: number; resetTime: number }> {
    const key = this.config.keyGenerator 
      ? this.config.keyGenerator(socket)
      : `rate_limit:${socket.handshake.address}`;

    const now = Date.now();
    const windowStart = now - this.config.windowMs;

    // Clean old entries
    await this.cleanOldEntries(key, windowStart);

    // Get current count
    const currentCount = await this.getCurrentCount(key, windowStart);
    
    if (currentCount >= this.config.maxRequests) {
      const oldestRequest = await this.getOldestRequest(key);
      return {
        allowed: false,
        remaining: 0,
        resetTime: oldestRequest + this.config.windowMs
      };
    }

    // Add current request
    await this.addRequest(key, now);

    return {
      allowed: true,
      remaining: this.config.maxRequests - currentCount - 1,
      resetTime: now + this.config.windowMs
    };
  }

  private async cleanOldEntries(key: string, windowStart: number): Promise<void> {
    const requests = await this.redis.get<number[]>(key) || [];
    const validRequests = requests.filter(timestamp => timestamp > windowStart);
    await this.redis.set(key, validRequests, Math.ceil(this.config.windowMs / 1000));
  }

  private async getCurrentCount(key: string, windowStart: number): Promise<number> {
    const requests = await this.redis.get<number[]>(key) || [];
    return requests.filter(timestamp => timestamp > windowStart).length;
  }

  private async getOldestRequest(key: string): Promise<number> {
    const requests = await this.redis.get<number[]>(key) || [];
    return requests.length > 0 ? Math.min(...requests) : Date.now();
  }

  private async addRequest(key: string, timestamp: number): Promise<void> {
    const requests = await this.redis.get<number[]>(key) || [];
    requests.push(timestamp);
    await this.redis.set(key, requests, Math.ceil(this.config.windowMs / 1000));
  }
}

export const createRateLimiter = (config: RateLimitConfig, redis: RedisManager) => {
  return new RateLimiter(config, redis);
};
