import { Request, Response, NextFunction } from 'express';
import { CatalogService } from '../services/catalogService';
import { 
  celestialObjectSchema, 
  celestialObjectUpdateSchema, 
  celestialObjectFilterSchema 
} from '../validation/celestialObjectSchema';
import { ZodError } from 'zod';

export class CatalogController {
  private catalogService: CatalogService;

  constructor() {
    this.catalogService = new CatalogService();
  }

  /**
   * Create a new celestial object
   */
  createObject = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const validatedData = celestialObjectSchema.parse(req.body);
      const celestialObject = await this.catalogService.createCelestialObject(validatedData);
      
      res.status(201).json({
        success: true,
        data: celestialObject,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get a celestial object by ID
   */
  getObject = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const celestialObject = await this.catalogService.getCelestialObject(id);

      if (!celestialObject) {
        res.status(404).json({
          success: false,
          message: 'Celestial object not found',
          timestamp: new Date().toISOString()
        });
        return;
      }

      res.json({
        success: true,
        data: celestialObject,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get all celestial objects with filtering and pagination
   */
  getObjects = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 50;

      // Build filter from query parameters
      const filter: any = {};
      if (req.query.query) filter.query = req.query.query;
      if (req.query.type) filter.type = req.query.type;
      if (req.query.minDistance) filter.minDistance = parseFloat(req.query.minDistance as string);
      if (req.query.maxDistance) filter.maxDistance = parseFloat(req.query.maxDistance as string);
      if (req.query.minMass) filter.minMass = parseFloat(req.query.minMass as string);
      if (req.query.maxMass) filter.maxMass = parseFloat(req.query.maxMass as string);

      const validatedFilter = Object.keys(filter).length > 0 
        ? celestialObjectFilterSchema.parse(filter) 
        : undefined;

      const result = await this.catalogService.getCelestialObjects(validatedFilter, page, limit);

      res.json({
        success: true,
        ...result,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Update a celestial object
   */
  updateObject = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const validatedData = celestialObjectUpdateSchema.parse(req.body);
      
      const celestialObject = await this.catalogService.updateCelestialObject(id, validatedData);

      if (!celestialObject) {
        res.status(404).json({
          success: false,
          message: 'Celestial object not found',
          timestamp: new Date().toISOString()
        });
        return;
      }

      res.json({
        success: true,
        data: celestialObject,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Delete a celestial object
   */
  deleteObject = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const deleted = await this.catalogService.deleteCelestialObject(id);

      if (!deleted) {
        res.status(404).json({
          success: false,
          message: 'Celestial object not found',
          timestamp: new Date().toISOString()
        });
        return;
      }

      res.status(204).send();
    } catch (error) {
      next(error);
    }
  };

  /**
   * Find nearby celestial objects
   */
  findNearby = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const rightAscension = parseFloat(req.query.rightAscension as string);
      const declination = parseFloat(req.query.declination as string);
      const distance = parseFloat(req.query.distance as string);
      const radius = parseFloat(req.query.radius as string);
      const limit = parseInt(req.query.limit as string) || 10;

      if (isNaN(rightAscension) || isNaN(declination) || isNaN(distance) || isNaN(radius)) {
        res.status(400).json({
          success: false,
          message: 'Invalid coordinates or radius parameters',
          timestamp: new Date().toISOString()
        });
        return;
      }

      const objects = await this.catalogService.findNearbyObjects(
        { rightAscension, declination, distance },
        radius,
        limit
      );

      res.json({
        success: true,
        data: objects,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Search celestial objects by name
   */
  searchByName = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = req.query.q as string;
      const limit = parseInt(req.query.limit as string) || 20;

      if (!query) {
        res.status(400).json({
          success: false,
          message: 'Search query parameter "q" is required',
          timestamp: new Date().toISOString()
        });
        return;
      }

      const objects = await this.catalogService.searchByName(query, limit);

      res.json({
        success: true,
        data: objects,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      next(error);
    }
  };
}
