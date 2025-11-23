import { CelestialObject, CelestialObjectFilter, PaginatedResponse } from '@cosmic-explorer/types';
import { CelestialObjectRepository } from '../repositories/celestialObjectRepository';
import { CelestialObjectInput, CelestialObjectUpdate } from '../validation/celestialObjectSchema';

export class CatalogService {
  private repository: CelestialObjectRepository;

  constructor() {
    this.repository = new CelestialObjectRepository();
  }

  /**
   * Create a new celestial object
   */
  async createCelestialObject(data: CelestialObjectInput): Promise<CelestialObject> {
    return await this.repository.create(data);
  }

  /**
   * Get a celestial object by ID
   */
  async getCelestialObject(id: string): Promise<CelestialObject | null> {
    return await this.repository.findById(id);
  }

  /**
   * Get all celestial objects with pagination and filtering
   */
  async getCelestialObjects(
    filter?: CelestialObjectFilter,
    page: number = 1,
    limit: number = 50
  ): Promise<PaginatedResponse<CelestialObject>> {
    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      this.repository.findAll(filter, limit, skip),
      this.repository.count(filter)
    ]);

    return {
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    };
  }

  /**
   * Update a celestial object
   */
  async updateCelestialObject(id: string, updates: CelestialObjectUpdate): Promise<CelestialObject | null> {
    return await this.repository.update(id, updates);
  }

  /**
   * Delete a celestial object
   */
  async deleteCelestialObject(id: string): Promise<boolean> {
    return await this.repository.delete(id);
  }

  /**
   * Find celestial objects near a given location
   */
  async findNearbyObjects(
    coordinates: { rightAscension: number; declination: number; distance: number },
    radiusInLightYears: number,
    limit: number = 10
  ): Promise<CelestialObject[]> {
    return await this.repository.findNearby(coordinates, radiusInLightYears, limit);
  }

  /**
   * Search celestial objects by name
   */
  async searchByName(query: string, limit: number = 20): Promise<CelestialObject[]> {
    return await this.repository.findAll({ query }, limit, 0);
  }
}
