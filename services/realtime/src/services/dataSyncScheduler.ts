import cron from 'node-cron';
import { RedisManager } from '../config/redis';
import { ExternalDataFetcher } from './externalDataFetcher';
import { DataTransformer } from './dataTransformer';
import { WebSocketManager } from './websocketManager';
import { CelestialObject, Position } from '@cosmic-explorer/types';

interface SyncJob {
  id: string;
  name: string;
  schedule: string; // Cron expression
  enabled: boolean;
  source: string;
  objectType: string;
  lastRun?: Date;
  nextRun?: Date;
  errorCount: number;
  maxRetries: number;
}

interface SyncResult {
  success: boolean;
  processed: number;
  errors: string[];
  duration: number;
}

export class DataSyncScheduler {
  private redis: RedisManager;
  private dataFetcher: ExternalDataFetcher;
  private dataTransformer: DataTransformer;
  private websocketManager: WebSocketManager;
  private jobs: Map<string, SyncJob> = new Map();
  private scheduledTasks: Map<string, cron.ScheduledTask> = new Map();

  constructor(
    redis: RedisManager,
    dataFetcher: ExternalDataFetcher,
    dataTransformer: DataTransformer,
    websocketManager: WebSocketManager
  ) {
    this.redis = redis;
    this.dataFetcher = dataFetcher;
    this.dataTransformer = dataTransformer;
    this.websocketManager = websocketManager;
    
    this.initializeDefaultJobs();
  }

  private initializeDefaultJobs(): void {
    // NASA API sync job - runs every 5 minutes
    this.addJob({
      id: 'nasa-positions',
      name: 'NASA Position Data Sync',
      schedule: '*/5 * * * *', // Every 5 minutes
      enabled: true,
      source: 'nasa',
      objectType: 'planet',
      errorCount: 0,
      maxRetries: 3
    });

    // Minor planet center sync - runs every hour
    this.addJob({
      id: 'mpc-asteroids',
      name: 'Minor Planet Center Asteroid Sync',
      schedule: '0 * * * *', // Every hour
      enabled: true,
      source: 'mpc',
      objectType: 'asteroid',
      errorCount: 0,
      maxRetries: 3
    });

    // Comet data sync - runs every 30 minutes
    this.addJob({
      id: 'comet-data',
      name: 'Comet Position Sync',
      schedule: '*/30 * * * *', // Every 30 minutes
      enabled: true,
      source: 'jpl',
      objectType: 'comet',
      errorCount: 0,
      maxRetries: 3
    });
  }

  addJob(job: SyncJob): void {
    this.jobs.set(job.id, job);
    
    if (job.enabled) {
      this.scheduleJob(job);
    }
  }

  private scheduleJob(job: SyncJob): void {
    // Cancel existing task if it exists
    const existingTask = this.scheduledTasks.get(job.id);
    if (existingTask) {
      existingTask.stop();
    }

    // Calculate next run time
    job.nextRun = this.getNextRunTime(job.schedule);

    // Schedule the task
    const task = cron.schedule(job.schedule, async () => {
      await this.executeJob(job.id);
    }, {
      scheduled: true,
      timezone: 'UTC'
    });

    this.scheduledTasks.set(job.id, task);
    
    console.log(`Scheduled job '${job.name}' with schedule: ${job.schedule}`);
  }

  private getNextRunTime(cronExpression: string): Date {
    // Simplified next run time calculation
    // In production, use a proper cron parser library
    const now = new Date();
    const nextRun = new Date(now.getTime() + 60000); // Add 1 minute as fallback
    return nextRun;
  }

  async executeJob(jobId: string): Promise<SyncResult> {
    const job = this.jobs.get(jobId);
    if (!job) {
      throw new Error(`Job ${jobId} not found`);
    }

    console.log(`Executing sync job: ${job.name}`);
    const startTime = Date.now();
    
    const result: SyncResult = {
      success: false,
      processed: 0,
      errors: [],
      duration: 0
    };

    try {
      // Update job status
      job.lastRun = new Date();
      job.nextRun = this.getNextRunTime(job.schedule);
      
      // Fetch data from external source
      const rawData = await this.dataFetcher.fetchData(job.source, job.objectType as any);
      
      // Transform and validate data
      const transformedData = await this.dataTransformer.transform(rawData, job.objectType as any);
      
      // Process each celestial object
      for (const object of transformedData) {
        try {
          // Calculate current position
          const position = await this.calculateObjectPosition(object);
          
          // Cache the position
          await this.redis.set(`position:${object.id}`, position, 300); // 5 minutes TTL
          
          // Cache the object data
          await this.redis.set(`object:${object.id}`, object, 3600); // 1 hour TTL
          
          // Broadcast position update
          await this.websocketManager.broadcastPositionUpdate(position);
          
          result.processed++;
        } catch (error) {
          const errorMsg = `Failed to process object ${object.id}: ${error}`;
          result.errors.push(errorMsg);
          console.error(errorMsg);
        }
      }
      
      // Reset error count on success
      job.errorCount = 0;
      result.success = true;
      
      console.log(`Job '${job.name}' completed successfully. Processed ${result.processed} objects.`);
      
    } catch (error) {
      const errorMsg = `Job execution failed: ${error}`;
      result.errors.push(errorMsg);
      job.errorCount++;
      
      console.error(errorMsg);
      
      // Check if this is a configuration error (HTTP 4xx) that shouldn't be retried
      const errorObj = error as any;
      const isConfigError = errorObj.message?.includes('400') || 
                           errorObj.message?.includes('404') || 
                           errorObj.message?.includes('401') || 
                           errorObj.message?.includes('403') ||
                           errorObj.message?.includes('Invalid parameters') ||
                           errorObj.message?.includes('API error');
      
      // Implement retry logic with better error handling
      if (isConfigError) {
        console.error(`Configuration error detected for job '${job.name}'. Disabling job to prevent retry loops.`);
        job.enabled = false;
        this.disableJob(jobId);
        result.success = false;
      } else if (job.errorCount <= job.maxRetries) {
        const retryDelay = Math.min(Math.pow(2, job.errorCount) * 60000, 1800000); // Max 30 minutes
        console.log(`Retrying job '${job.name}' in ${retryDelay / 60000} minutes... (Attempt ${job.errorCount}/${job.maxRetries})`);
        setTimeout(() => this.executeJob(jobId), retryDelay);
      } else {
        console.error(`Job '${job.name}' exceeded max retries (${job.maxRetries}). Disabling job.`);
        job.enabled = false;
        this.disableJob(jobId);
        result.success = false;
      }
    }
    
    result.duration = Date.now() - startTime;
    
    // Store job result for monitoring
    await this.redis.set(`job_result:${jobId}:${Date.now()}`, result, 86400); // 24 hours TTL
    
    return result;
  }

  private async calculateObjectPosition(object: CelestialObject): Promise<Position> {
    // Import PositionCalculator dynamically to avoid circular dependencies
    const { PositionCalculator } = await import('./positionCalculator');
    return PositionCalculator.calculatePosition(object);
  }

  enableJob(jobId: string): void {
    const job = this.jobs.get(jobId);
    if (job) {
      job.enabled = true;
      this.scheduleJob(job);
    }
  }

  disableJob(jobId: string): void {
    const job = this.jobs.get(jobId);
    const task = this.scheduledTasks.get(jobId);
    
    if (job) {
      job.enabled = false;
    }
    
    if (task) {
      task.stop();
      this.scheduledTasks.delete(jobId);
    }
  }

  getJobStatus(jobId: string): SyncJob | null {
    return this.jobs.get(jobId) || null;
  }

  getAllJobs(): SyncJob[] {
    return Array.from(this.jobs.values());
  }

  async getJobHistory(jobId: string, limit: number = 10): Promise<SyncResult[]> {
    const pattern = `job_result:${jobId}:*`;
    const keys = await this.redis.keys(pattern);
    
    // Sort keys by timestamp (descending)
    keys.sort((a, b) => {
      const timestampA = parseInt(a.split(':').pop() || '0');
      const timestampB = parseInt(b.split(':').pop() || '0');
      return timestampB - timestampA;
    });
    
    // Get results for the most recent runs
    const recentKeys = keys.slice(0, limit);
    const results: SyncResult[] = [];
    
    for (const key of recentKeys) {
      const result = await this.redis.get<SyncResult>(key);
      if (result) {
        results.push(result);
      }
    }
    
    return results;
  }

  async forceRunJob(jobId: string): Promise<SyncResult> {
    return await this.executeJob(jobId);
  }

  // Graceful shutdown
  async shutdown(): Promise<void> {
    console.log('Shutting down data sync scheduler...');
    
    // Stop all scheduled tasks
    for (const [jobId, task] of this.scheduledTasks) {
      task.stop();
      console.log(`Stopped scheduled job: ${jobId}`);
    }
    
    this.scheduledTasks.clear();
    console.log('Data sync scheduler shutdown complete');
  }
}
