import { ExportService } from '../services/exportService';
import { ExportRequest } from '../types/export';

describe('ExportService', () => {
  let exportService: ExportService;

  beforeEach(() => {
    exportService = new ExportService();
  });

  describe('createExportJob', () => {
    it('should create a new export job', async () => {
      const request: ExportRequest = {
        format: 'json',
        userId: 'test-user-id',
        limit: 100
      };

      const job = await exportService.createExportJob(request);

      expect(job).toBeDefined();
      expect(job.id).toBeDefined();
      expect(job.format).toBe('json');
      expect(job.userId).toBe('test-user-id');
      expect(job.status).toBe('pending');
      expect(job.progress).toBe(0);
    });

    it('should validate export format', async () => {
      const request: ExportRequest = {
        format: 'invalid' as any,
        userId: 'test-user-id'
      };

      await expect(exportService.createExportJob(request)).rejects.toThrow();
    });
  });

  describe('getExportJob', () => {
    it('should return null for non-existent job', async () => {
      const job = await exportService.getExportJob('non-existent-id');
      expect(job).toBeNull();
    });
  });

  describe('getUserExportJobs', () => {
    it('should return empty array for user with no jobs', async () => {
      const jobs = await exportService.getUserExportJobs('test-user-id');
      expect(jobs).toEqual([]);
    });
  });
});