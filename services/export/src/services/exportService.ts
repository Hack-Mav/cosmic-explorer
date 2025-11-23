import { v4 as uuidv4 } from 'uuid';
import * as fs from 'fs/promises';
import * as path from 'path';
import neo4j from 'neo4j-driver';
import { CelestialObject } from '@cosmic-explorer/types';
import { DatabaseConfig } from '../config/database';
import { ExportRequest, ExportJob, ExportFormat, BatchProcessingConfig } from '../types/export';
import { CsvExporter } from './exporters/csvExporter';
import { JsonExporter } from './exporters/jsonExporter';
import { XmlExporter } from './exporters/xmlExporter';
import { AnalyticsService } from './analyticsService';

export class ExportService {
  private static readonly EXPORT_DIR = process.env.EXPORT_STORAGE_PATH || './exports';
  private static readonly MAX_FILE_SIZE_MB = parseInt(process.env.MAX_EXPORT_SIZE_MB || '100');
  private static readonly BATCH_CONFIG: BatchProcessingConfig = {
    batchSize: 1000,
    maxConcurrentBatches: 3,
    retryAttempts: 3,
    retryDelay: 1000
  };

  private csvExporter = new CsvExporter();
  private jsonExporter = new JsonExporter();
  private xmlExporter = new XmlExporter();
  private analyticsService = new AnalyticsService();

  constructor() {
    this.ensureExportDirectory();
  }

  async createExportJob(request: ExportRequest): Promise<ExportJob> {
    const jobId = uuidv4();
    const job: ExportJob = {
      id: jobId,
      userId: request.userId,
      format: request.format,
      status: 'pending',
      progress: 0,
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days
    };

    // Store job in Redis
    const redisClient = DatabaseConfig.getRedisClient();
    await redisClient.setEx(
      `export_job:${jobId}`,
      7 * 24 * 60 * 60, // 7 days TTL
      JSON.stringify(job)
    );

    // Track export job creation
    this.analyticsService.trackExportJob(request.userId, request.format, 'pending').catch(error => {
      console.error('Failed to track export job creation:', error);
    });

    // Start processing asynchronously
    this.processExportJob(request, job).catch(error => {
      console.error(`Export job ${jobId} failed:`, error);
      this.updateJobStatus(jobId, 'failed', { error: error.message });
    });

    return job;
  }

  async getExportJob(jobId: string): Promise<ExportJob | null> {
    const redisClient = DatabaseConfig.getRedisClient();
    const jobData = await redisClient.get(`export_job:${jobId}`);
    
    if (!jobData) {
      return null;
    }

    return JSON.parse(jobData);
  }

  async getUserExportJobs(userId: string): Promise<ExportJob[]> {
    const redisClient = DatabaseConfig.getRedisClient();
    const keys = await redisClient.keys('export_job:*');
    const jobs: ExportJob[] = [];

    for (const key of keys) {
      const jobData = await redisClient.get(key);
      if (jobData) {
        const job = JSON.parse(jobData);
        if (job.userId === userId) {
          jobs.push(job);
        }
      }
    }

    return jobs.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async downloadExportFile(jobId: string, userId: string): Promise<{ filePath: string; fileName: string } | null> {
    const job = await this.getExportJob(jobId);
    
    if (!job || job.userId !== userId || job.status !== 'completed' || !job.filePath) {
      return null;
    }

    const filePath = path.join(ExportService.EXPORT_DIR, job.filePath);
    
    try {
      await fs.access(filePath);
      const fileName = `celestial_objects_${job.id}.${job.format}`;
      return { filePath, fileName };
    } catch {
      return null;
    }
  }

  private async processExportJob(request: ExportRequest, job: ExportJob): Promise<void> {
    await this.updateJobStatus(job.id, 'processing');

    try {
      // Get total count for progress tracking
      const totalRecords = await this.getCelestialObjectCount(request.filter);
      await this.updateJobStatus(job.id, 'processing', { totalRecords });

      // Generate filename
      const fileName = `${job.id}.${request.format}`;
      const filePath = path.join(ExportService.EXPORT_DIR, fileName);

      // Process data in batches
      const exporter = this.getExporter(request.format);
      await exporter.initializeFile(filePath);

      let processedRecords = 0;
      let offset = 0;

      while (processedRecords < totalRecords) {
        const batchSize = Math.min(ExportService.BATCH_CONFIG.batchSize, totalRecords - processedRecords);
        const objects = await this.getCelestialObjects(request.filter, offset, batchSize, request.fields);

        await exporter.appendBatch(objects);
        
        processedRecords += objects.length;
        offset += batchSize;

        const progress = Math.round((processedRecords / totalRecords) * 100);
        await this.updateJobStatus(job.id, 'processing', { 
          processedRecords, 
          progress 
        });

        // Check file size limit
        const stats = await fs.stat(filePath);
        if (stats.size > ExportService.MAX_FILE_SIZE_MB * 1024 * 1024) {
          throw new Error(`Export file exceeds maximum size limit of ${ExportService.MAX_FILE_SIZE_MB}MB`);
        }
      }

      await exporter.finalizeFile();

      // Get final file size
      const stats = await fs.stat(filePath);
      
      const completedAt = new Date();
      const processingTime = completedAt.getTime() - job.createdAt.getTime();

      await this.updateJobStatus(job.id, 'completed', {
        filePath: fileName,
        fileSize: stats.size,
        completedAt
      });

      // Track successful completion
      this.analyticsService.trackExportJob(
        job.userId, 
        job.format, 
        'completed', 
        processingTime, 
        totalRecords
      ).catch(error => {
        console.error('Failed to track export completion:', error);
      });

    } catch (error) {
      await this.updateJobStatus(job.id, 'failed', { 
        error: error instanceof Error ? error.message : 'Unknown error' 
      });

      // Track failure
      this.analyticsService.trackExportJob(job.userId, job.format, 'failed').catch(trackError => {
        console.error('Failed to track export failure:', trackError);
      });

      throw error;
    }
  }

  private async updateJobStatus(jobId: string, status: ExportJob['status'], updates: Partial<ExportJob> = {}): Promise<void> {
    const redisClient = DatabaseConfig.getRedisClient();
    const jobData = await redisClient.get(`export_job:${jobId}`);
    
    if (jobData) {
      const job = JSON.parse(jobData);
      const updatedJob = { ...job, status, ...updates };
      
      await redisClient.setEx(
        `export_job:${jobId}`,
        7 * 24 * 60 * 60, // 7 days TTL
        JSON.stringify(updatedJob)
      );
    }
  }

  private async getCelestialObjectCount(filter?: ExportRequest['filter']): Promise<number> {
    const session = DatabaseConfig.getNeo4jSession();
    
    try {
      const whereClause = this.buildWhereClause(filter);
      const query = `
        MATCH (obj:CelestialObject)
        ${whereClause}
        RETURN count(obj) as count
      `;

      const result = await session.run(query, this.buildQueryParams(filter));
      return result.records[0]?.get('count')?.toNumber() || 0;
    } finally {
      await session.close();
    }
  }

  private async getCelestialObjects(
    filter?: ExportRequest['filter'],
    offset: number = 0,
    limit: number = 1000,
    fields?: string[]
  ): Promise<CelestialObject[]> {
    const session = DatabaseConfig.getNeo4jSession();
    
    try {
      const whereClause = this.buildWhereClause(filter);
      const returnClause = fields ? this.buildReturnClause(fields) : 'obj';
      
      const query = `
        MATCH (obj:CelestialObject)
        ${whereClause}
        RETURN ${returnClause}
        ORDER BY obj.name
        SKIP $offset
        LIMIT $limit
      `;

      const params = {
        ...this.buildQueryParams(filter),
        offset: neo4j.int(offset),
        limit: neo4j.int(limit)
      };

      const result = await session.run(query, params);
      
      return result.records.map(record => {
        const obj = record.get('obj');
        return this.mapNeo4jNodeToCelestialObject(obj);
      });
    } finally {
      await session.close();
    }
  }

  private buildWhereClause(filter?: ExportRequest['filter']): string {
    if (!filter) return '';

    const conditions: string[] = [];

    if (filter.objectTypes?.length) {
      conditions.push('obj.type IN $objectTypes');
    }

    if (filter.dateRange) {
      conditions.push('obj.discoveryDate >= $startDate AND obj.discoveryDate <= $endDate');
    }

    if (filter.coordinates) {
      if (filter.coordinates.minRa !== undefined) {
        conditions.push('obj.rightAscension >= $minRa');
      }
      if (filter.coordinates.maxRa !== undefined) {
        conditions.push('obj.rightAscension <= $maxRa');
      }
      if (filter.coordinates.minDec !== undefined) {
        conditions.push('obj.declination >= $minDec');
      }
      if (filter.coordinates.maxDec !== undefined) {
        conditions.push('obj.declination <= $maxDec');
      }
    }

    if (filter.properties) {
      if (filter.properties.minMass !== undefined) {
        conditions.push('obj.mass >= $minMass');
      }
      if (filter.properties.maxMass !== undefined) {
        conditions.push('obj.mass <= $maxMass');
      }
      if (filter.properties.minRadius !== undefined) {
        conditions.push('obj.radius >= $minRadius');
      }
      if (filter.properties.maxRadius !== undefined) {
        conditions.push('obj.radius <= $maxRadius');
      }
    }

    return conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  }

  private buildQueryParams(filter?: ExportRequest['filter']): Record<string, any> {
    const params: Record<string, any> = {};

    if (filter?.objectTypes?.length) {
      params.objectTypes = filter.objectTypes;
    }

    if (filter?.dateRange) {
      params.startDate = filter.dateRange.start;
      params.endDate = filter.dateRange.end;
    }

    if (filter?.coordinates) {
      if (filter.coordinates.minRa !== undefined) params.minRa = filter.coordinates.minRa;
      if (filter.coordinates.maxRa !== undefined) params.maxRa = filter.coordinates.maxRa;
      if (filter.coordinates.minDec !== undefined) params.minDec = filter.coordinates.minDec;
      if (filter.coordinates.maxDec !== undefined) params.maxDec = filter.coordinates.maxDec;
    }

    if (filter?.properties) {
      if (filter.properties.minMass !== undefined) params.minMass = filter.properties.minMass;
      if (filter.properties.maxMass !== undefined) params.maxMass = filter.properties.maxMass;
      if (filter.properties.minRadius !== undefined) params.minRadius = filter.properties.minRadius;
      if (filter.properties.maxRadius !== undefined) params.maxRadius = filter.properties.maxRadius;
    }

    return params;
  }

  private buildReturnClause(fields: string[]): string {
    const fieldMappings: Record<string, string> = {
      'id': 'obj.id',
      'name': 'obj.name',
      'type': 'obj.type',
      'coordinates': 'obj.coordinates',
      'mass': 'obj.mass',
      'radius': 'obj.radius',
      'temperature': 'obj.temperature'
    };

    const returnFields = fields
      .filter(field => fieldMappings[field])
      .map(field => `${fieldMappings[field]} as ${field}`);

    return returnFields.length > 0 ? returnFields.join(', ') : 'obj';
  }

  private mapNeo4jNodeToCelestialObject(node: any): CelestialObject {
    const properties = node.properties;
    
    return {
      id: properties.id,
      name: properties.name,
      alternativeNames: properties.alternativeNames || [],
      type: properties.type,
      classification: properties.classification,
      coordinates: {
        rightAscension: properties.rightAscension,
        declination: properties.declination,
        distance: properties.distance
      },
      physicalProperties: {
        mass: properties.mass,
        radius: properties.radius,
        density: properties.density,
        gravity: properties.gravity,
        temperature: properties.temperature,
        luminosity: properties.luminosity,
        rotationPeriod: properties.rotationPeriod
      },
      chemicalComposition: properties.chemicalComposition ? JSON.parse(properties.chemicalComposition) : undefined,
      orbitalData: properties.orbitalData ? JSON.parse(properties.orbitalData) : undefined,
      discoveryInfo: {
        discoveredBy: properties.discoveredBy,
        discoveryDate: properties.discoveryDate ? new Date(properties.discoveryDate) : undefined,
        relatedMissions: properties.relatedMissions || []
      },
      visualizationData: {
        thumbnailUrl: properties.thumbnailUrl || '',
        modelUrl: properties.modelUrl,
        textureUrls: properties.textureUrls || [],
        color: properties.color,
        brightness: properties.brightness
      },
      lastUpdated: new Date(properties.lastUpdated)
    };
  }

  private getExporter(format: ExportFormat) {
    switch (format) {
      case 'csv':
        return this.csvExporter;
      case 'json':
        return this.jsonExporter;
      case 'xml':
        return this.xmlExporter;
      default:
        throw new Error(`Unsupported export format: ${format}`);
    }
  }

  async subscribeToJobProgress(jobId: string, userId: string) {
    // This would typically use a pub/sub mechanism like Redis Streams
    // or WebSocket connections for real-time updates
    // For now, returning a placeholder that would be implemented with
    // a proper subscription mechanism
    
    const self = this;
    return {
      [Symbol.asyncIterator]: async function* () {
        // Placeholder implementation
        // In a real implementation, this would yield job progress updates
        // as they occur during processing
        const job = await self.getExportJob(jobId);
        if (job && job.userId === userId) {
          yield job;
        }
      }
    };
  }

  private async ensureExportDirectory(): Promise<void> {
    try {
      await fs.access(ExportService.EXPORT_DIR);
    } catch {
      await fs.mkdir(ExportService.EXPORT_DIR, { recursive: true });
    }
  }
}