import rateLimit from 'express-rate-limit';
import { Request, Response } from 'express';
import { DatabaseConfig } from '../config/database';

// Redis-based rate limiting store
class RedisStore {
  private redisClient = DatabaseConfig.getRedisClient();

  async increment(key: string): Promise<{ totalHits: number; resetTime?: Date }> {
    const multi = this.redisClient.multi();
    
    multi.incr(key);
    multi.expire(key, 3600); // 1 hour TTL
    multi.ttl(key);
    
    const results = await multi.exec();
    
    const totalHits = results?.[0] as number || 0;
    const ttl = results?.[2] as number || 3600;
    
    return {
      totalHits,
      resetTime: ttl > 0 ? new Date(Date.now() + ttl * 1000) : undefined
    };
  }

  async decrement(key: string): Promise<void> {
    await this.redisClient.decr(key);
  }

  async resetKey(key: string): Promise<void> {
    await this.redisClient.del(key);
  }
}

// General API rate limiter
export const apiRateLimit = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '3600000'), // 1 hour
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '1000'), // 1000 requests per hour
  message: {
    error: 'Too many API requests',
    message: 'You have exceeded the API rate limit. Please try again later.',
    retryAfter: 'Check the Retry-After header for when to retry'
  },
  standardHeaders: true,
  legacyHeaders: false,
  store: new RedisStore() as any,
  keyGenerator: (req: Request): string => {
    // Use user ID if authenticated, otherwise IP address
    return req.user?.id || req.ip || 'unknown';
  },
  skip: (req: Request) => {
    // Skip rate limiting for health checks and documentation
    return req.path === '/health' || req.path.startsWith('/api-docs');
  }
});

// Export-specific rate limiter (more restrictive)
export const exportRateLimit = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '3600000'), // 1 hour
  max: (req: Request) => {
    // Different limits based on user role
    if (req.user?.role === 'admin') return 100;
    if (req.user?.role === 'researcher') return 10;
    return 5; // Default for registered users
  },
  message: {
    error: 'Export rate limit exceeded',
    message: 'You have exceeded the export rate limit. Please try again later.',
    limits: {
      admin: '100 exports per hour',
      researcher: '10 exports per hour',
      registered: '5 exports per hour'
    }
  },
  standardHeaders: true,
  legacyHeaders: false,
  store: new RedisStore() as any,
  keyGenerator: (req: Request): string => {
    return `export:${req.user?.id || req.ip || 'unknown'}`;
  }
});

// GraphQL rate limiter
export const graphqlRateLimit = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '3600000'), // 1 hour
  max: (req: Request) => {
    // Higher limits for GraphQL as queries can be more complex
    if (req.user?.role === 'admin') return 10000;
    if (req.user?.role === 'researcher') return 5000;
    if (req.user?.role === 'registered') return 2000;
    return 100; // Guest users
  },
  message: {
    error: 'GraphQL rate limit exceeded',
    message: 'You have exceeded the GraphQL query rate limit.',
    limits: {
      admin: '10,000 queries per hour',
      researcher: '5,000 queries per hour',
      registered: '2,000 queries per hour',
      guest: '100 queries per hour'
    }
  },
  standardHeaders: true,
  legacyHeaders: false,
  store: new RedisStore() as any,
  keyGenerator: (req: Request): string => {
    return `graphql:${req.user?.id || req.ip || 'unknown'}`;
  }
});

// Download rate limiter (for completed exports)
export const downloadRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 50, // 50 downloads per 15 minutes
  message: {
    error: 'Download rate limit exceeded',
    message: 'Too many download requests. Please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false,
  store: new RedisStore() as any,
  keyGenerator: (req: Request): string => {
    return `download:${req.user?.id || req.ip || 'unknown'}`;
  }
});