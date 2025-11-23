import { Request, Response, NextFunction } from 'express';
import { SearchService, SearchFilters } from '../services/searchService';

export class SearchController {
  private searchService: SearchService;

  constructor() {
    this.searchService = new SearchService();
  }

  /**
   * Autocomplete endpoint for search suggestions
   */
  autocomplete = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = req.query.q as string;
      const limit = parseInt(req.query.limit as string) || 10;

      if (!query) {
        res.status(400).json({
          success: false,
          message: 'Query parameter "q" is required',
          timestamp: new Date().toISOString()
        });
        return;
      }

      if (query.length < 2) {
        res.json({
          success: true,
          data: [],
          timestamp: new Date().toISOString()
        });
        return;
      }

      const results = await this.searchService.autocomplete(query, limit);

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
   * Advanced search with multiple filters
   */
  advancedSearch = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 50;
      const sortBy = (req.query.sortBy as string) || 'name';
      const sortOrder = (req.query.sortOrder as 'asc' | 'desc') || 'asc';

      // Build filters from query parameters
      const filters: SearchFilters = {};

      if (req.query.query) {
        filters.query = req.query.query as string;
      }

      if (req.query.types) {
        const typesParam = req.query.types as string;
        filters.types = typesParam.split(',').map(t => t.trim());
      }

      if (req.query.minDistance) {
        filters.minDistance = parseFloat(req.query.minDistance as string);
      }

      if (req.query.maxDistance) {
        filters.maxDistance = parseFloat(req.query.maxDistance as string);
      }

      if (req.query.minMass) {
        filters.minMass = parseFloat(req.query.minMass as string);
      }

      if (req.query.maxMass) {
        filters.maxMass = parseFloat(req.query.maxMass as string);
      }

      if (req.query.minRadius) {
        filters.minRadius = parseFloat(req.query.minRadius as string);
      }

      if (req.query.maxRadius) {
        filters.maxRadius = parseFloat(req.query.maxRadius as string);
      }

      if (req.query.minTemperature) {
        filters.minTemperature = parseFloat(req.query.minTemperature as string);
      }

      if (req.query.maxTemperature) {
        filters.maxTemperature = parseFloat(req.query.maxTemperature as string);
      }

      if (req.query.spectralClass) {
        filters.spectralClass = req.query.spectralClass as string;
      }

      if (req.query.discoveryDateStart) {
        filters.discoveryDateStart = new Date(req.query.discoveryDateStart as string);
      }

      if (req.query.discoveryDateEnd) {
        filters.discoveryDateEnd = new Date(req.query.discoveryDateEnd as string);
      }

      const result = await this.searchService.advancedSearch(filters, page, limit, sortBy, sortOrder);

      res.json({
        success: true,
        data: result.data,
        pagination: {
          page: result.page,
          limit,
          total: result.total,
          totalPages: result.totalPages
        },
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get available filter options
   */
  getFilterSuggestions = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const suggestions = await this.searchService.getFilterSuggestions();

      res.json({
        success: true,
        data: suggestions,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Clear search cache (admin only)
   */
  clearCache = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      await this.searchService.clearCache();

      res.json({
        success: true,
        message: 'Search cache cleared successfully',
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      next(error);
    }
  };
}
