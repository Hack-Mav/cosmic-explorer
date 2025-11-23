import { CelestialObject, CelestialObjectFilter } from '@cosmic-explorer/types';
import { CelestialObjectRepository } from '../repositories/celestialObjectRepository';
import { DatabaseConfig } from '../config/database';

export interface AutocompleteResult {
  id: string;
  name: string;
  type: string;
  distance: number;
}

export interface SearchFilters {
  query?: string;
  types?: string[];
  minDistance?: number;
  maxDistance?: number;
  minMass?: number;
  maxMass?: number;
  minRadius?: number;
  maxRadius?: number;
  minTemperature?: number;
  maxTemperature?: number;
  spectralClass?: string;
  discoveryDateStart?: Date;
  discoveryDateEnd?: Date;
}

export class SearchService {
  private repository: CelestialObjectRepository;
  private readonly AUTOCOMPLETE_CACHE_TTL = 300; // 5 minutes

  constructor() {
    this.repository = new CelestialObjectRepository();
  }

  /**
   * Autocomplete search with caching
   */
  async autocomplete(query: string, limit: number = 10): Promise<AutocompleteResult[]> {
    if (!query || query.length < 2) {
      return [];
    }

    const cacheKey = `autocomplete:${query.toLowerCase()}:${limit}`;
    
    try {
      // Try to get from cache
      const redis = DatabaseConfig.getRedisClient();
      const cached = await redis.get(cacheKey);
      
      if (cached) {
        return JSON.parse(cached);
      }
    } catch (error) {
      console.warn('Redis cache unavailable, proceeding without cache:', error);
    }

    // Query database
    const objects = await this.repository.findAll({ query }, limit, 0);
    
    const results: AutocompleteResult[] = objects.map(obj => ({
      id: obj.id,
      name: obj.name,
      type: obj.type,
      distance: obj.coordinates.distance
    }));

    // Cache results
    try {
      const redis = DatabaseConfig.getRedisClient();
      await redis.setEx(cacheKey, this.AUTOCOMPLETE_CACHE_TTL, JSON.stringify(results));
    } catch (error) {
      console.warn('Failed to cache autocomplete results:', error);
    }

    return results;
  }

  /**
   * Advanced search with multiple filters
   */
  async advancedSearch(
    filters: SearchFilters,
    page: number = 1,
    limit: number = 50,
    sortBy: string = 'name',
    sortOrder: 'asc' | 'desc' = 'asc'
  ): Promise<{ data: CelestialObject[]; total: number; page: number; totalPages: number }> {
    const skip = (page - 1) * limit;
    
    // Build filter object
    const filter: CelestialObjectFilter = {};
    
    if (filters.query) {
      filter.query = filters.query;
    }
    
    if (filters.types && filters.types.length === 1) {
      filter.type = filters.types[0] as any;
    }
    
    if (filters.minDistance !== undefined) {
      filter.minDistance = filters.minDistance;
    }
    
    if (filters.maxDistance !== undefined) {
      filter.maxDistance = filters.maxDistance;
    }
    
    if (filters.minMass !== undefined) {
      filter.minMass = filters.minMass;
    }
    
    if (filters.maxMass !== undefined) {
      filter.maxMass = filters.maxMass;
    }

    // Get results with custom filtering
    const [data, total] = await Promise.all([
      this.repository.findAll(filter, limit, skip),
      this.repository.count(filter)
    ]);

    // Apply additional client-side filters that aren't in the repository
    let filteredData = data;

    if (filters.types && filters.types.length > 1) {
      filteredData = filteredData.filter(obj => filters.types!.includes(obj.type));
    }

    if (filters.minRadius !== undefined) {
      filteredData = filteredData.filter(obj => 
        obj.physicalProperties.radius && obj.physicalProperties.radius >= filters.minRadius!
      );
    }

    if (filters.maxRadius !== undefined) {
      filteredData = filteredData.filter(obj => 
        obj.physicalProperties.radius && obj.physicalProperties.radius <= filters.maxRadius!
      );
    }

    if (filters.minTemperature !== undefined) {
      filteredData = filteredData.filter(obj => 
        obj.physicalProperties.temperature && obj.physicalProperties.temperature >= filters.minTemperature!
      );
    }

    if (filters.maxTemperature !== undefined) {
      filteredData = filteredData.filter(obj => 
        obj.physicalProperties.temperature && obj.physicalProperties.temperature <= filters.maxTemperature!
      );
    }

    if (filters.spectralClass) {
      filteredData = filteredData.filter(obj => 
        obj.chemicalComposition?.spectralClass === filters.spectralClass
      );
    }

    if (filters.discoveryDateStart) {
      filteredData = filteredData.filter(obj => 
        obj.discoveryInfo.discoveryDate && obj.discoveryInfo.discoveryDate >= filters.discoveryDateStart!
      );
    }

    if (filters.discoveryDateEnd) {
      filteredData = filteredData.filter(obj => 
        obj.discoveryInfo.discoveryDate && obj.discoveryInfo.discoveryDate <= filters.discoveryDateEnd!
      );
    }

    // Sort results
    filteredData = this.sortResults(filteredData, sortBy, sortOrder);

    return {
      data: filteredData,
      total,
      page,
      totalPages: Math.ceil(total / limit)
    };
  }

  /**
   * Get filter suggestions based on current data
   */
  async getFilterSuggestions(): Promise<{
    types: string[];
    spectralClasses: string[];
    distanceRange: { min: number; max: number };
    massRange: { min: number; max: number };
  }> {
    const cacheKey = 'filter:suggestions';
    
    try {
      const redis = DatabaseConfig.getRedisClient();
      const cached = await redis.get(cacheKey);
      
      if (cached) {
        return JSON.parse(cached);
      }
    } catch (error) {
      console.warn('Redis cache unavailable:', error);
    }

    // This would ideally be a database query, but for now we'll return static suggestions
    const suggestions = {
      types: ['planet', 'star', 'galaxy', 'nebula', 'comet', 'asteroid', 'black_hole', 'quasar', 'moon', 'dwarf_planet'],
      spectralClasses: ['O', 'B', 'A', 'F', 'G', 'K', 'M'],
      distanceRange: { min: 0, max: 1000000 },
      massRange: { min: 0, max: 1e32 }
    };

    try {
      const redis = DatabaseConfig.getRedisClient();
      await redis.setEx(cacheKey, 3600, JSON.stringify(suggestions)); // Cache for 1 hour
    } catch (error) {
      console.warn('Failed to cache filter suggestions:', error);
    }

    return suggestions;
  }

  /**
   * Sort results by specified field
   */
  private sortResults(data: CelestialObject[], sortBy: string, sortOrder: 'asc' | 'desc'): CelestialObject[] {
    return data.sort((a, b) => {
      let aValue: any;
      let bValue: any;

      switch (sortBy) {
        case 'name':
          aValue = a.name.toLowerCase();
          bValue = b.name.toLowerCase();
          break;
        case 'distance':
          aValue = a.coordinates.distance;
          bValue = b.coordinates.distance;
          break;
        case 'mass':
          aValue = a.physicalProperties.mass || 0;
          bValue = b.physicalProperties.mass || 0;
          break;
        case 'radius':
          aValue = a.physicalProperties.radius || 0;
          bValue = b.physicalProperties.radius || 0;
          break;
        case 'temperature':
          aValue = a.physicalProperties.temperature || 0;
          bValue = b.physicalProperties.temperature || 0;
          break;
        case 'discoveryDate':
          aValue = a.discoveryInfo.discoveryDate?.getTime() || 0;
          bValue = b.discoveryInfo.discoveryDate?.getTime() || 0;
          break;
        default:
          aValue = a.name.toLowerCase();
          bValue = b.name.toLowerCase();
      }

      if (aValue < bValue) return sortOrder === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });
  }

  /**
   * Clear search cache
   */
  async clearCache(): Promise<void> {
    try {
      const redis = DatabaseConfig.getRedisClient();
      const keys = await redis.keys('autocomplete:*');
      if (keys.length > 0) {
        await redis.del(keys);
      }
      await redis.del('filter:suggestions');
    } catch (error) {
      console.warn('Failed to clear search cache:', error);
    }
  }
}
