import { Request, Response, NextFunction } from 'express';
import { ExternalDataService } from '../services/externalDataService';

export class SyncController {
  private externalDataService: ExternalDataService;

  constructor() {
    this.externalDataService = new ExternalDataService();
  }

  /**
   * Trigger manual sync from NASA
   */
  syncNASA = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.externalDataService.syncNASAData();

      res.json({
        success: true,
        data: result,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Trigger manual sync from ESA
   */
  syncESA = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.externalDataService.syncESAData();

      res.json({
        success: true,
        data: result,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Trigger manual sync from Minor Planet Center
   */
  syncMPC = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.externalDataService.syncMPCData();

      res.json({
        success: true,
        data: result,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Trigger sync from all sources
   */
  syncAll = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const results = await this.externalDataService.syncAllSources();

      res.json({
        success: true,
        data: results,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get sync status and history
   */
  getSyncStatus = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const sources = ['NASA', 'ESA', 'MPC'];
      const status = sources.map(source => ({
        source,
        lastSync: this.externalDataService.getLastSyncTime(source)
      }));

      res.json({
        success: true,
        data: status,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      next(error);
    }
  };
}
