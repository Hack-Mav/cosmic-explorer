import { Request, Response, NextFunction } from 'express';
import { AnalyticsService } from '../services/analyticsService';

const analyticsService = new AnalyticsService();

export const trackApiUsage = (req: Request, res: Response, next: NextFunction): void => {
  const startTime = Date.now();

  // Override res.end to capture response metrics
  const originalEnd = res.end;
  
  res.end = function(chunk?: any, encoding?: any): Response {
    const responseTime = Date.now() - startTime;
    
    // Track the request asynchronously
    analyticsService.trackApiRequest(
      req.user?.id || null,
      req.route?.path || req.path,
      req.method,
      res.statusCode,
      responseTime
    ).catch(error => {
      console.error('Failed to track API usage:', error);
    });

    // Call the original end method
    return originalEnd.call(this, chunk, encoding) as Response;
  };

  next();
};