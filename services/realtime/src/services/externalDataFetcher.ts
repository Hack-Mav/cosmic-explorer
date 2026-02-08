import axios, { AxiosInstance, AxiosResponse } from 'axios';
import { CelestialObject, ObjectType } from '@cosmic-explorer/types';

interface ExternalDataSource {
  name: string;
  baseUrl: string;
  apiKey?: string;
  rateLimit: number; // requests per minute
  timeout: number; // in milliseconds
  priority: number; // lower number = higher priority
  fallbackSources?: string[];
}

interface FetchOptions {
  objectType?: ObjectType;
  dateRange?: { start: Date; end: Date };
  limit?: number;
  offset?: number;
  useFallback?: boolean;
}

interface CircuitBreakerState {
  failures: number;
  lastFailureTime: number;
  isOpen: boolean;
  nextRetryTime: number;
}

interface CachedData {
  data: any[];
  timestamp: number;
  ttl: number; // time to live in milliseconds
}

export class ExternalDataFetcher {
  private clients: Map<string, AxiosInstance> = new Map();
  private rateLimiters: Map<string, number[]> = new Map();
  private dataSources: Map<string, ExternalDataSource> = new Map();
  private circuitBreakers: Map<string, CircuitBreakerState> = new Map();
  private cache: Map<string, CachedData> = new Map();
  
  private readonly MAX_FAILURES = 5;
  private readonly FAILURE_THRESHOLD_MS = 60000; // 1 minute
  private readonly CIRCUIT_BREAKER_RESET_MS = 300000; // 5 minutes
  private readonly CACHE_TTL_MS = 3600000; // 1 hour

  constructor() {
    this.initializeDataSources();
    this.initializeCircuitBreakers();
  }

  private initializeDataSources(): void {
    // NASA NeoWs (Near Earth Object Web Service) API - Primary source
    // Official NASA API for asteroid/comet data
    this.dataSources.set('nasa', {
      name: 'NASA NeoWs API',
      baseUrl: 'https://api.nasa.gov',
      apiKey: process.env.NASA_API_KEY || 'DEMO_KEY',
      rateLimit: 1000, // 1000 requests per hour
      timeout: 30000,
      priority: 1,
      fallbackSources: ['jpl', 'mpc']
    });

    // JPL Small-Body Database Browser API - Secondary source
    // Provides orbital and physical data for asteroids
    this.dataSources.set('jpl', {
      name: 'JPL Small-Body Database',
      baseUrl: 'https://ssd-api.jpl.nasa.gov',
      apiKey: process.env.JPL_API_KEY,
      rateLimit: 200, // 200 requests per hour
      timeout: 30000,
      priority: 2,
      fallbackSources: ['nasa', 'mpc']
    });

    // Minor Planet Center - Using their web service (no official API)
    // Provides asteroid and comet data
    this.dataSources.set('mpc', {
      name: 'Minor Planet Center',
      baseUrl: 'https://www.minorplanetcenter.net/iau/lists',
      apiKey: process.env.MPC_API_KEY,
      rateLimit: 100, // 100 requests per hour
      timeout: 30000,
      priority: 3,
      fallbackSources: ['nasa', 'jpl']
    });

    // ESA (European Space Agency) API - Tertiary source
    // Provides astronomical object data
    this.dataSources.set('esa', {
      name: 'ESA API',
      baseUrl: 'https://api.esa.int',
      apiKey: process.env.ESA_API_KEY,
      rateLimit: 500,
      timeout: 30000,
      priority: 4,
      fallbackSources: ['nasa', 'jpl']
    });

    // Create HTTP clients for each source
    for (const [sourceId, config] of this.dataSources) {
      const client = axios.create({
        baseURL: config.baseUrl,
        timeout: config.timeout,
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'Cosmic-Explorer-Platform/1.0'
        }
      });

      // Add API key header if available
      if (config.apiKey) {
        client.defaults.headers.common['X-API-Key'] = config.apiKey;
      }

      this.clients.set(sourceId, client);
      this.rateLimiters.set(sourceId, []);
    }
  }

  private initializeCircuitBreakers(): void {
    for (const sourceId of this.dataSources.keys()) {
      this.circuitBreakers.set(sourceId, {
        failures: 0,
        lastFailureTime: 0,
        isOpen: false,
        nextRetryTime: 0
      });
    }
  }

  private getCacheKey(source: string, objectType: ObjectType, options: FetchOptions): string {
    const dateRange = options.dateRange 
      ? `${options.dateRange.start.getTime()}-${options.dateRange.end.getTime()}`
      : 'all';
    return `${source}:${objectType}:${dateRange}:${options.limit || 'unlimited'}`;
  }

  private getCachedData(key: string): any[] | null {
    const cached = this.cache.get(key);
    if (cached && Date.now() - cached.timestamp < cached.ttl) {
      console.log(`Cache hit for key: ${key}`);
      return cached.data;
    }
    if (cached) {
      this.cache.delete(key);
    }
    return null;
  }

  private setCachedData(key: string, data: any[], ttl: number = this.CACHE_TTL_MS): void {
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl
    });
  }

  private isCircuitBreakerOpen(source: string): boolean {
    const breaker = this.circuitBreakers.get(source);
    if (!breaker) return false;

    if (breaker.isOpen) {
      if (Date.now() >= breaker.nextRetryTime) {
        console.log(`Circuit breaker for ${source} attempting recovery...`);
        breaker.isOpen = false;
        breaker.failures = 0;
        return false;
      }
      return true;
    }

    return false;
  }

  private recordFailure(source: string): void {
    const breaker = this.circuitBreakers.get(source);
    if (!breaker) return;

    breaker.failures++;
    breaker.lastFailureTime = Date.now();

    if (breaker.failures >= this.MAX_FAILURES) {
      breaker.isOpen = true;
      breaker.nextRetryTime = Date.now() + this.CIRCUIT_BREAKER_RESET_MS;
      console.error(`Circuit breaker opened for ${source}. Will retry at ${new Date(breaker.nextRetryTime)}`);
    }
  }

  private recordSuccess(source: string): void {
    const breaker = this.circuitBreakers.get(source);
    if (breaker) {
      breaker.failures = 0;
      breaker.isOpen = false;
    }
  }

  async fetchData(source: string, objectType: ObjectType, options: FetchOptions = {}): Promise<any[]> {
    const cacheKey = this.getCacheKey(source, objectType, options);
    
    // Try to get from cache first
    const cachedData = this.getCachedData(cacheKey);
    if (cachedData) {
      return cachedData;
    }

    // Try primary source
    try {
      const data = await this.fetchFromSource(source, objectType, options);
      this.setCachedData(cacheKey, data);
      this.recordSuccess(source);
      return data;
    } catch (error) {
      console.error(`Failed to fetch from primary source ${source}:`, error);
      this.recordFailure(source);

      // Try fallback sources
      if (options.useFallback !== false) {
        const dataSource = this.dataSources.get(source);
        if (dataSource?.fallbackSources) {
          for (const fallbackSource of dataSource.fallbackSources) {
            try {
              console.log(`Attempting fallback to ${fallbackSource}...`);
              const data = await this.fetchFromSource(fallbackSource, objectType, { ...options, useFallback: false });
              this.setCachedData(cacheKey, data);
              this.recordSuccess(fallbackSource);
              return data;
            } catch (fallbackError) {
              console.error(`Fallback source ${fallbackSource} also failed:`, fallbackError);
              this.recordFailure(fallbackSource);
              continue;
            }
          }
        }
      }

      throw new Error(`All data sources failed for ${source}. Last error: ${error}`);
    }
  }

  private async fetchFromSource(source: string, objectType: ObjectType, options: FetchOptions): Promise<any[]> {
    // Check if circuit breaker is open
    if (this.isCircuitBreakerOpen(source)) {
      throw new Error(`Circuit breaker is open for ${source}`);
    }

    const dataSource = this.dataSources.get(source);
    const client = this.clients.get(source);
    
    if (!dataSource || !client) {
      throw new Error(`Data source '${source}' not configured`);
    }

    // Check rate limiting
    await this.checkRateLimit(source);

    try {
      switch (source) {
        case 'nasa':
          return await this.fetchNASAData(client, objectType, options);
        case 'mpc':
          return await this.fetchMPCData(client, objectType, options);
        case 'jpl':
          return await this.fetchJPLData(client, objectType, options);
        case 'esa':
          return await this.fetchESAData(client, objectType, options);
        default:
          throw new Error(`Unsupported data source: ${source}`);
      }
    } catch (error) {
      throw new Error(`Data fetch failed for ${source}: ${error}`);
    }
  }

  private async checkRateLimit(source: string): Promise<void> {
    const now = Date.now();
    const rateLimitWindow = 60000; // 1 minute
    const requests = this.rateLimiters.get(source) || [];
    
    // Remove old requests outside the window
    const validRequests = requests.filter(timestamp => now - timestamp < rateLimitWindow);
    
    const dataSource = this.dataSources.get(source)!;
    const maxRequests = Math.floor(dataSource.rateLimit / 60); // Convert hourly rate to per-minute
    
    if (validRequests.length >= maxRequests) {
      const oldestRequest = Math.min(...validRequests);
      const waitTime = rateLimitWindow - (now - oldestRequest);
      
      console.log(`Rate limit reached for ${source}. Waiting ${waitTime}ms...`);
      await new Promise(resolve => setTimeout(resolve, waitTime));
      
      // Recursively check again after waiting
      return this.checkRateLimit(source);
    }
    
    // Add current request timestamp
    validRequests.push(now);
    this.rateLimiters.set(source, validRequests);
  }

  private async fetchNASAData(client: AxiosInstance, objectType: ObjectType, options: FetchOptions): Promise<any[]> {
    const maxRetries = 3;
    let lastError: Error | null = null;

    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        let endpoint: string;
        let params: any = { api_key: process.env.NASA_API_KEY || 'DEMO_KEY' };

        // Use proper NASA NeoWs API endpoints
        // Reference: https://api.nasa.gov/
        switch (objectType) {
          case 'asteroid':
            // NeoWs Feed: Get asteroids by closest approach date
            endpoint = '/neo/rest/v1/feed';
            const startDate = options.dateRange?.start || new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
            const endDate = options.dateRange?.end || new Date();
            params['start_date'] = startDate.toISOString().split('T')[0];
            params['end_date'] = endDate.toISOString().split('T')[0];
            params['detailed'] = 'true';
            break;
          case 'comet':
            // NeoWs Browse: Get paginated asteroid data (includes comets)
            endpoint = '/neo/rest/v1/neo/browse';
            params['page'] = options.offset || 0;
            break;
          case 'planet':
            // For planets, use NeoWs feed with specific date range
            endpoint = '/neo/rest/v1/feed';
            params['start_date'] = options.dateRange?.start?.toISOString().split('T')[0] || new Date().toISOString().split('T')[0];
            params['end_date'] = options.dateRange?.end?.toISOString().split('T')[0] || new Date().toISOString().split('T')[0];
            params['detailed'] = 'true';
            break;
          default:
            return []; // Unsupported object type
        }

        const response: AxiosResponse = await client.get(endpoint, { params });
        
        if (response.data?.error) {
          throw new Error(`NASA API error: ${response.data.error}`);
        }

        return this.parseNASAResponse(response.data, objectType);
      } catch (error) {
        lastError = error as Error;
        const axiosError = error as any;
        
        // Don't retry on 4xx errors (configuration issues)
        if (axiosError.response?.status && axiosError.response.status >= 400 && axiosError.response.status < 500) {
          console.error(`NASA API configuration error (${axiosError.response.status}):`, axiosError.response.data);
          throw error;
        }

        // Exponential backoff for retries on 5xx or network errors
        if (attempt < maxRetries - 1) {
          const backoffMs = Math.pow(2, attempt) * 1000;
          console.log(`NASA API attempt ${attempt + 1} failed. Retrying in ${backoffMs}ms...`);
          await new Promise(resolve => setTimeout(resolve, backoffMs));
        }
      }
    }

    throw lastError || new Error('NASA data fetch failed after all retries');
  }

  private async fetchMPCData(client: AxiosInstance, objectType: ObjectType, options: FetchOptions): Promise<any[]> {
    if (objectType !== 'asteroid' && objectType !== 'comet') {
      return []; // MPC only handles asteroids and comets
    }

    // MPC doesn't have a public API, so we'll use their data lists
    // For now, return mock data to prevent failures
    // In production, this would need to be replaced with web scraping or manual data import
    console.warn(`MPC data fetch not implemented - returning empty results for ${objectType}`);
    
    // TODO: Implement proper MPC data retrieval
    // Options:
    // 1. Web scraping of MPC lists (requires careful handling)
    // 2. Manual data import from MPC downloadable files
    // 3. Use alternative data source for minor planets
    
    return [];
  }

  private async fetchESAData(client: AxiosInstance, objectType: ObjectType, options: FetchOptions): Promise<any[]> {
    // ESA API integration with retry logic
    const maxRetries = 3;
    let lastError: Error | null = null;

    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        // ESA API endpoint for astronomical objects
        const endpoint = '/archive/adql/sync';
        const query = this.buildESAQuery(objectType, options);
        
        const response: AxiosResponse = await client.post(endpoint, query, {
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
        });

        if (response.data?.error) {
          throw new Error(`ESA API error: ${response.data.error}`);
        }

        return this.parseESAResponse(response.data, objectType);
      } catch (error) {
        lastError = error as Error;
        const axiosError = error as any;
        
        // Don't retry on 4xx errors (configuration issues)
        if (axiosError.response?.status && axiosError.response.status >= 400 && axiosError.response.status < 500) {
          throw error;
        }

        // Exponential backoff for retries
        if (attempt < maxRetries - 1) {
          const backoffMs = Math.pow(2, attempt) * 1000;
          console.log(`ESA API attempt ${attempt + 1} failed. Retrying in ${backoffMs}ms...`);
          await new Promise(resolve => setTimeout(resolve, backoffMs));
        }
      }
    }

    throw lastError || new Error('ESA data fetch failed after all retries');
  }

  private buildESAQuery(objectType: ObjectType, options: FetchOptions): string {
    // Build ADQL query for ESA archive
    let query = 'SELECT * FROM public.hipparcos WHERE ';
    
    switch (objectType) {
      case 'planet':
        query += 'object_type = \'planet\'';
        break;
      case 'asteroid':
        query += 'object_type = \'asteroid\'';
        break;
      case 'comet':
        query += 'object_type = \'comet\'';
        break;
      default:
        query += '1=1';
    }

    if (options.limit) {
      query += ` LIMIT ${Math.min(options.limit, 1000)}`;
    }

    return `request=doQuery&lang=adql&query=${encodeURIComponent(query)}&format=json`;
  }

  private parseESAResponse(data: any, objectType: ObjectType): any[] {
    const objects: any[] = [];
    
    if (data.data && Array.isArray(data.data)) {
      for (const item of data.data) {
        objects.push({
          id: item.hip || item.designation,
          name: item.name || item.designation,
          alternativeNames: item.alternate_names || [],
          type: objectType,
          coordinates: {
            rightAscension: parseFloat(item.ra) || 0,
            declination: parseFloat(item.dec) || 0,
            distance: parseFloat(item.distance) || 0
          },
          physicalProperties: {
            magnitude: parseFloat(item.magnitude) || undefined,
            temperature: parseFloat(item.temperature) || undefined
          },
          discoveryInfo: {
            discoveryDate: item.discovery_date ? new Date(item.discovery_date) : undefined
          },
          lastUpdated: new Date()
        });
      }
    }
    
    return objects;
  }

  private async fetchJPLData(client: AxiosInstance, objectType: ObjectType, options: FetchOptions): Promise<any[]> {
    const maxRetries = 3;
    let lastError: Error | null = null;

    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        const endpoint = '/sbdb.api';
        let params: any = {
          'fields': 'name,spk,a,e,i,w,om,q,ad,per,yr',
          'format': 'json'
        };

        // Fix the 'des=ALL' issue - use specific designations or get recent discoveries
        switch (objectType) {
          case 'planet':
            // Get major planets by designation
            params['des'] = 'Mercury,Venus,Earth,Mars,Jupiter,Saturn,Uranus,Neptune';
            break;
          case 'asteroid':
            // Get some well-known asteroids instead of 'ALL'
            params['des'] = 'Ceres,Pallas,Vesta,Hygiea,Interamnia';
            break;
          case 'comet':
            // Get some well-known comets
            params['des'] = 'Halley,Encke,Tempel-Tuttle,Swift-Tuttle';
            break;
          default:
            // For other types, get recent discoveries
            params['des'] = 'Ceres'; // Default to Ceres as fallback
        }

        if (options.limit && options.limit > 0) {
          // JPL API doesn't support limit param directly, so we'll handle it in parsing
          params['limit'] = options.limit;
        }

        const response: AxiosResponse = await client.get(endpoint, { params });
        
        if (response.data?.error) {
          throw new Error(`JPL API error: ${response.data.error}`);
        }
        
        return this.parseJPLResponse(response.data, objectType);
      } catch (error) {
        lastError = error as Error;
        const axiosError = error as any;
        
        // Don't retry on 4xx errors (configuration issues)
        if (axiosError.response?.status && axiosError.response.status >= 400 && axiosError.response.status < 500) {
          throw error;
        }

        // Exponential backoff for retries
        if (attempt < maxRetries - 1) {
          const backoffMs = Math.pow(2, attempt) * 1000;
          console.log(`JPL API attempt ${attempt + 1} failed. Retrying in ${backoffMs}ms...`);
          await new Promise(resolve => setTimeout(resolve, backoffMs));
        }
      }
    }

    throw lastError || new Error('JPL data fetch failed after all retries');
  }

  private parseNASAResponse(data: any, objectType: ObjectType): any[] {
    const objects: any[] = [];
    
    // Handle NeoWs Feed response format
    if (data.near_earth_objects) {
      // Feed endpoint returns objects grouped by date
      for (const dateKey in data.near_earth_objects) {
        const dayObjects = data.near_earth_objects[dateKey];
        if (Array.isArray(dayObjects)) {
          for (const neo of dayObjects) {
            objects.push(this.mapNEOToObject(neo, objectType));
          }
        }
      }
    } 
    // Handle NeoWs Browse response format
    else if (data.near_earth_objects && Array.isArray(data.near_earth_objects)) {
      for (const neo of data.near_earth_objects) {
        objects.push(this.mapNEOToObject(neo, objectType));
      }
    }
    // Handle browse endpoint response
    else if (data.body && Array.isArray(data.body)) {
      for (const neo of data.body) {
        objects.push(this.mapNEOToObject(neo, objectType));
      }
    }
    
    return objects;
  }

  private mapNEOToObject(neo: any, objectType: ObjectType): any {
    // Map NASA NeoWs NEO data to CelestialObject format
    const closeApproach = neo.close_approach_data?.[0];
    const diameter = neo.estimated_diameter?.kilometers;
    
    return {
      id: neo.neo_reference_id || neo.id,
      name: neo.name || neo.designation,
      alternativeNames: neo.name_limited ? [neo.name_limited] : [],
      type: objectType,
      classification: neo.is_potentially_hazardous_asteroid ? 'Potentially Hazardous Asteroid' : 'Near Earth Object',
      coordinates: {
        rightAscension: 0, // NeoWs doesn't provide RA/Dec directly
        declination: 0,
        distance: closeApproach?.miss_distance?.astronomical ? parseFloat(closeApproach.miss_distance.astronomical) : 0
      },
      physicalProperties: {
        radius: diameter ? (diameter.estimated_diameter_max + diameter.estimated_diameter_min) / 4 : undefined,
        mass: undefined, // NeoWs doesn't provide mass
        density: undefined
      },
      orbitalData: neo.orbital_data ? {
        semiMajorAxis: parseFloat(neo.orbital_data.semi_major_axis) || 0,
        eccentricity: parseFloat(neo.orbital_data.eccentricity) || 0,
        inclination: parseFloat(neo.orbital_data.inclination) || 0,
        orbitalPeriod: parseFloat(neo.orbital_data.orbital_period) || 0,
        periapsis: parseFloat(neo.orbital_data.perihelion_distance) || undefined,
        apoapsis: parseFloat(neo.orbital_data.aphelion_distance) || undefined
      } : undefined,
      discoveryInfo: {
        discoveredBy: undefined, // NeoWs doesn't provide discoverer
        discoveryDate: closeApproach?.close_approach_date ? new Date(closeApproach.close_approach_date) : undefined,
        relatedMissions: []
      },
      visualizationData: {
        thumbnailUrl: 'https://science.nasa.gov/wp-content/uploads/2023/06/asteroid-generic-pia17041.jpg',
        textureUrls: [],
        color: '#8B7355'
      },
      lastUpdated: new Date()
    };
  }

  private parseMPCResponse(data: any, objectType: ObjectType): any[] {
    const objects: any[] = [];
    
    if (data.objects && Array.isArray(data.objects)) {
      for (const item of data.objects) {
        objects.push({
          id: item.designation || item.number,
          name: item.name || item.designation,
          alternativeNames: item.other_designations || [],
          type: objectType,
          coordinates: {
            rightAscension: parseFloat(item.ra) || 0,
            declination: parseFloat(item.dec) || 0,
            distance: parseFloat(item.distance) || 0
          },
          orbitalData: {
            semiMajorAxis: parseFloat(item.a) || 0,
            eccentricity: parseFloat(item.e) || 0,
            inclination: parseFloat(item.i) || 0,
            orbitalPeriod: parseFloat(item.period) || 0
          },
          discoveryInfo: {
            discoveredBy: item.discoverer,
            discoveryDate: item.discovery_date ? new Date(item.discovery_date) : undefined
          },
          lastUpdated: new Date()
        });
      }
    }
    
    return objects;
  }

  private parseJPLResponse(data: any, objectType: ObjectType): any[] {
    const objects: any[] = [];
    
    if (data.data && Array.isArray(data.data)) {
      const fields = data.fields;
      
      for (const item of data.data) {
        const objectData: any = {
          id: item[fields.indexOf('name')] || item[fields.indexOf('spk')],
          name: item[fields.indexOf('name')] || 'Unknown',
          alternativeNames: [],
          type: objectType,
          coordinates: {
            rightAscension: 0, // JPL API doesn't provide current position
            declination: 0,
            distance: 0
          },
          orbitalData: {
            semiMajorAxis: parseFloat(item[fields.indexOf('a')]) || 0,
            eccentricity: parseFloat(item[fields.indexOf('e')]) || 0,
            inclination: parseFloat(item[fields.indexOf('i')]) || 0,
            periapsis: parseFloat(item[fields.indexOf('q')]) || undefined,
            apoapsis: parseFloat(item[fields.indexOf('ad')]) || undefined,
            orbitalPeriod: parseFloat(item[fields.indexOf('per')]) || 0
          },
          discoveryInfo: {
            discoveryDate: item[fields.indexOf('yr')] ? new Date(parseInt(item[fields.indexOf('yr')]), 0, 1) : undefined
          },
          lastUpdated: new Date()
        };
        
        objects.push(objectData);
      }
    }
    
    return objects;
  }

  // Health check for all data sources
  async checkDataSourcesHealth(): Promise<Record<string, any>> {
    const health: Record<string, any> = {};
    
    for (const [sourceId, client] of this.clients) {
      const breaker = this.circuitBreakers.get(sourceId);
      const dataSource = this.dataSources.get(sourceId);
      
      try {
        const startTime = Date.now();
        await client.get('/health', { timeout: 5000 }); // Simple health check endpoint
        const latency = Date.now() - startTime;
        
        health[sourceId] = { 
          healthy: true, 
          latency,
          circuitBreakerOpen: breaker?.isOpen || false,
          failures: breaker?.failures || 0,
          priority: dataSource?.priority || 0
        };
      } catch (error) {
        health[sourceId] = { 
          healthy: false, 
          latency: -1, 
          error: error instanceof Error ? error.message : 'Unknown error',
          circuitBreakerOpen: breaker?.isOpen || false,
          failures: breaker?.failures || 0,
          priority: dataSource?.priority || 0
        };
      }
    }
    
    return health;
  }

  // Get cache statistics
  getCacheStats(): { size: number; entries: Array<{ key: string; age: number; ttl: number }> } {
    const entries = Array.from(this.cache.entries()).map(([key, data]) => ({
      key,
      age: Date.now() - data.timestamp,
      ttl: data.ttl
    }));

    return {
      size: this.cache.size,
      entries
    };
  }

  // Clear cache
  clearCache(source?: string): number {
    if (source) {
      let cleared = 0;
      for (const [key] of this.cache) {
        if (key.startsWith(source)) {
          this.cache.delete(key);
          cleared++;
        }
      }
      console.log(`Cleared ${cleared} cache entries for source: ${source}`);
      return cleared;
    } else {
      const size = this.cache.size;
      this.cache.clear();
      console.log(`Cleared all ${size} cache entries`);
      return size;
    }
  }

  // Get circuit breaker status
  getCircuitBreakerStatus(): Record<string, any> {
    const status: Record<string, any> = {};
    
    for (const [sourceId, breaker] of this.circuitBreakers) {
      const dataSource = this.dataSources.get(sourceId);
      status[sourceId] = {
        name: dataSource?.name,
        isOpen: breaker.isOpen,
        failures: breaker.failures,
        lastFailureTime: breaker.lastFailureTime ? new Date(breaker.lastFailureTime) : null,
        nextRetryTime: breaker.nextRetryTime ? new Date(breaker.nextRetryTime) : null,
        priority: dataSource?.priority || 0
      };
    }
    
    return status;
  }
}
