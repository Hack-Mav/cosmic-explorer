import { Request, Response } from 'express';
import { AnalyticsService } from '../services/analyticsService';

export class AnalyticsController {
  private analyticsService = new AnalyticsService();

  async getUsageMetrics(req: Request, res: Response): Promise<void> {
    try {
      const { timeframe } = req.query;
      
      if (!req.user || req.user.role !== 'admin') {
        res.status(403).json({ error: 'Admin access required' });
        return;
      }

      const validTimeframes = ['hour', 'day', 'week', 'month'];
      const selectedTimeframe = validTimeframes.includes(timeframe as string) 
        ? (timeframe as 'hour' | 'day' | 'week' | 'month')
        : 'day';

      const metrics = await this.analyticsService.getUsageMetrics(selectedTimeframe);
      
      res.json({
        timeframe: selectedTimeframe,
        metrics,
        generatedAt: new Date().toISOString()
      });
    } catch (error) {
      console.error('Get usage metrics error:', error);
      res.status(500).json({
        error: 'Failed to get usage metrics',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  async getExportMetrics(req: Request, res: Response): Promise<void> {
    try {
      if (!req.user || req.user.role !== 'admin') {
        res.status(403).json({ error: 'Admin access required' });
        return;
      }

      const metrics = await this.analyticsService.getExportMetrics();
      
      res.json({
        metrics,
        generatedAt: new Date().toISOString()
      });
    } catch (error) {
      console.error('Get export metrics error:', error);
      res.status(500).json({
        error: 'Failed to get export metrics',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  async getUserStats(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.user?.id;
      
      if (!userId) {
        res.status(401).json({ error: 'Authentication required' });
        return;
      }

      // Users can only see their own stats unless they're admin
      const targetUserId = req.params.userId || userId;
      
      if (targetUserId !== userId && req.user?.role !== 'admin') {
        res.status(403).json({ error: 'Access denied' });
        return;
      }

      const stats = await this.analyticsService.getUserUsageStats(targetUserId);
      
      res.json({
        userId: targetUserId,
        stats,
        generatedAt: new Date().toISOString()
      });
    } catch (error) {
      console.error('Get user stats error:', error);
      res.status(500).json({
        error: 'Failed to get user statistics',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  async getSystemHealth(req: Request, res: Response): Promise<void> {
    try {
      if (!req.user || req.user.role !== 'admin') {
        res.status(403).json({ error: 'Admin access required' });
        return;
      }

      const [usageMetrics, exportMetrics] = await Promise.all([
        this.analyticsService.getUsageMetrics('hour'),
        this.analyticsService.getExportMetrics()
      ]);

      const health = {
        status: 'healthy',
        uptime: process.uptime(),
        memory: process.memoryUsage(),
        cpu: process.cpuUsage(),
        api: {
          totalRequests: usageMetrics.totalRequests,
          averageResponseTime: usageMetrics.averageResponseTime,
          errorRate: usageMetrics.errorRate
        },
        exports: {
          totalExports: exportMetrics.totalExports,
          averageProcessingTime: exportMetrics.averageProcessingTime,
          successRate: exportMetrics.exportsByStatus.completed / exportMetrics.totalExports * 100 || 0
        },
        timestamp: new Date().toISOString()
      };

      // Determine overall health status
      if (usageMetrics.errorRate > 5) {
        health.status = 'degraded';
      }
      
      if (usageMetrics.errorRate > 15 || usageMetrics.averageResponseTime > 5000) {
        health.status = 'unhealthy';
      }

      res.json(health);
    } catch (error) {
      console.error('Get system health error:', error);
      res.status(500).json({
        status: 'unhealthy',
        error: 'Failed to get system health',
        message: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString()
      });
    }
  }
}