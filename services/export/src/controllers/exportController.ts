import { Request, Response } from 'express';
import { ExportService } from '../services/exportService';
import { ExportRequest } from '../types/export';
import { z } from 'zod';

const exportRequestSchema = z.object({
  format: z.enum(['csv', 'json', 'xml']),
  filter: z.object({
    objectTypes: z.array(z.string()).optional(),
    dateRange: z.object({
      start: z.string().transform(str => new Date(str)),
      end: z.string().transform(str => new Date(str))
    }).optional(),
    coordinates: z.object({
      minRa: z.number().optional(),
      maxRa: z.number().optional(),
      minDec: z.number().optional(),
      maxDec: z.number().optional()
    }).optional(),
    properties: z.object({
      minMass: z.number().optional(),
      maxMass: z.number().optional(),
      minRadius: z.number().optional(),
      maxRadius: z.number().optional()
    }).optional()
  }).optional(),
  fields: z.array(z.string()).optional(),
  limit: z.number().max(100000).optional()
});

export class ExportController {
  private exportService = new ExportService();

  async createExport(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json({ error: 'Authentication required' });
        return;
      }

      const validatedData = exportRequestSchema.parse(req.body);
      
      const exportRequest: ExportRequest = {
        ...validatedData,
        userId
      };

      const job = await this.exportService.createExportJob(exportRequest);
      
      res.status(202).json({
        message: 'Export job created successfully',
        jobId: job.id,
        status: job.status,
        estimatedCompletionTime: '5-30 minutes depending on data size'
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({
          error: 'Invalid request data',
          details: error.errors
        });
        return;
      }

      console.error('Export creation error:', error);
      res.status(500).json({
        error: 'Failed to create export job',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  async getExportStatus(req: Request, res: Response): Promise<void> {
    try {
      const { jobId } = req.params;
      const userId = req.user?.id;

      if (!userId) {
        res.status(401).json({ error: 'Authentication required' });
        return;
      }

      const job = await this.exportService.getExportJob(jobId);
      
      if (!job) {
        res.status(404).json({ error: 'Export job not found' });
        return;
      }

      if (job.userId !== userId) {
        res.status(403).json({ error: 'Access denied' });
        return;
      }

      res.json({
        jobId: job.id,
        status: job.status,
        progress: job.progress,
        totalRecords: job.totalRecords,
        processedRecords: job.processedRecords,
        createdAt: job.createdAt,
        completedAt: job.completedAt,
        expiresAt: job.expiresAt,
        error: job.error,
        downloadUrl: job.status === 'completed' ? `/api/v1/export/${jobId}/download` : null
      });
    } catch (error) {
      console.error('Export status error:', error);
      res.status(500).json({
        error: 'Failed to get export status',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  async downloadExport(req: Request, res: Response): Promise<void> {
    try {
      const { jobId } = req.params;
      const userId = req.user?.id;

      if (!userId) {
        res.status(401).json({ error: 'Authentication required' });
        return;
      }

      const fileInfo = await this.exportService.downloadExportFile(jobId, userId);
      
      if (!fileInfo) {
        res.status(404).json({ error: 'Export file not found or not ready' });
        return;
      }

      res.download(fileInfo.filePath, fileInfo.fileName, (err) => {
        if (err) {
          console.error('Download error:', err);
          if (!res.headersSent) {
            res.status(500).json({ error: 'Failed to download file' });
          }
        }
      });
    } catch (error) {
      console.error('Export download error:', error);
      res.status(500).json({
        error: 'Failed to download export',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  async getUserExports(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.user?.id;

      if (!userId) {
        res.status(401).json({ error: 'Authentication required' });
        return;
      }

      const jobs = await this.exportService.getUserExportJobs(userId);
      
      const jobSummaries = jobs.map(job => ({
        jobId: job.id,
        format: job.format,
        status: job.status,
        progress: job.progress,
        totalRecords: job.totalRecords,
        createdAt: job.createdAt,
        completedAt: job.completedAt,
        expiresAt: job.expiresAt,
        fileSize: job.fileSize,
        downloadUrl: job.status === 'completed' ? `/api/v1/export/${job.id}/download` : null
      }));

      res.json({
        exports: jobSummaries,
        total: jobSummaries.length
      });
    } catch (error) {
      console.error('Get user exports error:', error);
      res.status(500).json({
        error: 'Failed to get user exports',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
}