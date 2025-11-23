import { DatabaseConfig } from '../config/database';

export interface UsageMetrics {
  totalRequests: number;
  requestsByEndpoint: Record<string, number>;
  requestsByUser: Record<string, number>;
  requestsByTimeframe: Record<string, number>;
  averageResponseTime: number;
  errorRate: number;
}

export interface ExportMetrics {
  totalExports: number;
  exportsByFormat: Record<string, number>;
  exportsByStatus: Record<string, number>;
  averageProcessingTime: number;
  totalDataExported: number;
  exportsByUser: Record<string, number>;
}

export class AnalyticsService {
  private redisClient = DatabaseConfig.getRedisClient();

  async trackApiRequest(
    userId: string | null,
    endpoint: string,
    method: string,
    statusCode: number,
    responseTime: number
  ): Promise<void> {
    const timestamp = new Date();
    const dateKey = timestamp.toISOString().split('T')[0]; // YYYY-MM-DD
    const hourKey = timestamp.toISOString().substring(0, 13); // YYYY-MM-DDTHH

    const multi = this.redisClient.multi();

    // Track total requests
    multi.incr('analytics:requests:total');
    multi.incr(`analytics:requests:date:${dateKey}`);
    multi.incr(`analytics:requests:hour:${hourKey}`);

    // Track by endpoint
    multi.incr(`analytics:requests:endpoint:${endpoint}`);
    multi.incr(`analytics:requests:method:${method}`);

    // Track by user (if authenticated)
    if (userId) {
      multi.incr(`analytics:requests:user:${userId}`);
    }

    // Track status codes
    multi.incr(`analytics:requests:status:${statusCode}`);

    // Track response times (using sorted sets for percentiles)
    multi.zAdd('analytics:response_times', { score: responseTime, value: `${timestamp.getTime()}` });

    // Set expiration for time-based keys (30 days)
    multi.expire(`analytics:requests:date:${dateKey}`, 30 * 24 * 60 * 60);
    multi.expire(`analytics:requests:hour:${hourKey}`, 30 * 24 * 60 * 60);

    await multi.exec();
  }

  async trackExportJob(
    userId: string,
    format: string,
    status: string,
    processingTime?: number,
    recordCount?: number
  ): Promise<void> {
    const timestamp = new Date();
    const dateKey = timestamp.toISOString().split('T')[0];

    const multi = this.redisClient.multi();

    // Track total exports
    multi.incr('analytics:exports:total');
    multi.incr(`analytics:exports:date:${dateKey}`);

    // Track by format
    multi.incr(`analytics:exports:format:${format}`);

    // Track by status
    multi.incr(`analytics:exports:status:${status}`);

    // Track by user
    multi.incr(`analytics:exports:user:${userId}`);

    // Track processing time and record count for completed exports
    if (status === 'completed' && processingTime && recordCount) {
      multi.zAdd('analytics:export_processing_times', { score: processingTime, value: `${timestamp.getTime()}` });
      multi.incrBy('analytics:exports:total_records', recordCount);
    }

    // Set expiration for date-based keys (90 days for exports)
    multi.expire(`analytics:exports:date:${dateKey}`, 90 * 24 * 60 * 60);

    await multi.exec();
  }

  async getUsageMetrics(timeframe: 'hour' | 'day' | 'week' | 'month' = 'day'): Promise<UsageMetrics> {
    const now = new Date();
    let startTime: Date;

    switch (timeframe) {
      case 'hour':
        startTime = new Date(now.getTime() - 60 * 60 * 1000);
        break;
      case 'day':
        startTime = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        break;
      case 'week':
        startTime = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case 'month':
        startTime = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
    }

    // Get total requests
    const totalRequests = await this.redisClient.get('analytics:requests:total');

    // Get requests by endpoint
    const endpointKeys = await this.redisClient.keys('analytics:requests:endpoint:*');
    const requestsByEndpoint: Record<string, number> = {};
    
    for (const key of endpointKeys) {
      const endpoint = key.replace('analytics:requests:endpoint:', '');
      const count = await this.redisClient.get(key);
      requestsByEndpoint[endpoint] = parseInt(count || '0');
    }

    // Get requests by user
    const userKeys = await this.redisClient.keys('analytics:requests:user:*');
    const requestsByUser: Record<string, number> = {};
    
    for (const key of userKeys) {
      const userId = key.replace('analytics:requests:user:', '');
      const count = await this.redisClient.get(key);
      requestsByUser[userId] = parseInt(count || '0');
    }

    // Get requests by timeframe
    const requestsByTimeframe: Record<string, number> = {};
    const timeKeys = await this.redisClient.keys(`analytics:requests:${timeframe}:*`);
    
    for (const key of timeKeys) {
      const timeKey = key.replace(`analytics:requests:${timeframe}:`, '');
      const count = await this.redisClient.get(key);
      requestsByTimeframe[timeKey] = parseInt(count || '0');
    }

    // Calculate average response time
    const responseTimes = await this.redisClient.zRangeWithScores('analytics:response_times', 0, -1);
    let averageResponseTime = 0;
    
    if (responseTimes.length > 0) {
      const times = responseTimes.map((item: any) => item.score);
      averageResponseTime = times.reduce((sum: number, time: number) => sum + time, 0) / times.length;
    }

    // Calculate error rate
    const successRequests = await this.redisClient.get('analytics:requests:status:200') || '0';
    const errorRequests = await this.redisClient.get('analytics:requests:status:500') || '0';
    const totalRequestsNum = parseInt(totalRequests || '0');
    const errorRate = totalRequestsNum > 0 ? 
      (parseInt(errorRequests) / totalRequestsNum) * 100 : 0;

    return {
      totalRequests: totalRequestsNum,
      requestsByEndpoint,
      requestsByUser,
      requestsByTimeframe,
      averageResponseTime,
      errorRate
    };
  }

  async getExportMetrics(): Promise<ExportMetrics> {
    // Get total exports
    const totalExports = await this.redisClient.get('analytics:exports:total');

    // Get exports by format
    const formatKeys = await this.redisClient.keys('analytics:exports:format:*');
    const exportsByFormat: Record<string, number> = {};
    
    for (const key of formatKeys) {
      const format = key.replace('analytics:exports:format:', '');
      const count = await this.redisClient.get(key);
      exportsByFormat[format] = parseInt(count || '0');
    }

    // Get exports by status
    const statusKeys = await this.redisClient.keys('analytics:exports:status:*');
    const exportsByStatus: Record<string, number> = {};
    
    for (const key of statusKeys) {
      const status = key.replace('analytics:exports:status:', '');
      const count = await this.redisClient.get(key);
      exportsByStatus[status] = parseInt(count || '0');
    }

    // Get exports by user
    const userKeys = await this.redisClient.keys('analytics:exports:user:*');
    const exportsByUser: Record<string, number> = {};
    
    for (const key of userKeys) {
      const userId = key.replace('analytics:exports:user:', '');
      const count = await this.redisClient.get(key);
      exportsByUser[userId] = parseInt(count || '0');
    }

    // Calculate average processing time
    const processingTimes = await this.redisClient.zRangeWithScores('analytics:export_processing_times', 0, -1);
    let averageProcessingTime = 0;
    
    if (processingTimes.length > 0) {
      const times = processingTimes.map((item: any) => item.score);
      averageProcessingTime = times.reduce((sum: number, time: number) => sum + time, 0) / times.length;
    }

    // Get total data exported
    const totalDataExported = await this.redisClient.get('analytics:exports:total_records');

    return {
      totalExports: parseInt(totalExports || '0'),
      exportsByFormat,
      exportsByStatus,
      averageProcessingTime,
      totalDataExported: parseInt(totalDataExported || '0'),
      exportsByUser
    };
  }

  async getUserUsageStats(userId: string): Promise<{
    totalRequests: number;
    totalExports: number;
    lastActivity: Date | null;
    requestsToday: number;
    exportsToday: number;
  }> {
    const today = new Date().toISOString().split('T')[0];

    const [
      totalRequests,
      totalExports,
      requestsToday,
      exportsToday
    ] = await Promise.all([
      this.redisClient.get(`analytics:requests:user:${userId}`),
      this.redisClient.get(`analytics:exports:user:${userId}`),
      this.redisClient.get(`analytics:requests:user:${userId}:date:${today}`),
      this.redisClient.get(`analytics:exports:user:${userId}:date:${today}`)
    ]);

    // Get last activity (this would need more sophisticated tracking)
    const lastActivity = null; // Placeholder - would need timestamp tracking

    return {
      totalRequests: parseInt(totalRequests || '0'),
      totalExports: parseInt(totalExports || '0'),
      lastActivity,
      requestsToday: parseInt(requestsToday || '0'),
      exportsToday: parseInt(exportsToday || '0')
    };
  }
}