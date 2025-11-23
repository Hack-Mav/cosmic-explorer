import axios, { AxiosInstance, AxiosResponse } from 'axios';
import { CelestialObject, ObjectType } from '@cosmic-explorer/types';

interface ExternalDataSource {
  name: string;
  baseUrl: string;
  apiKey?: string;
  rateLimit: number; // requests per minute
  timeout: number; // in milliseconds
}

interface FetchOptions {
  objectType?: ObjectType;
  dateRange?: { start: Date; end: Date };
  limit?: number;
  offset?: number;
}

export class ExternalDataFetcher {
  private clients: Map<string, AxiosInstance> = new Map();
  private rateLimiters: Map<string, number[]> = new Map();
  private dataSources: Map<string, ExternalDataSource> = new Map();

  constructor() {
    this.initializeDataSources();
  }

  private initializeDataSources(): void {
    // NASA Horizons System
    this.dataSources.set('nasa', {
      name: 'NASA Horizons',
      baseUrl: 'https://ssd.jpl.nasa.gov/api/horizons.api',
      apiKey: process.env.NASA_API_KEY,
      rateLimit: 1000, // 1000 requests per hour
      timeout: 30000
    });

    // Minor Planet Center
    this.dataSources.set('mpc', {
      name: 'Minor Planet Center',
      baseUrl: 'https://minorplanetcenter.net/api',
      apiKey: process.env.MPC_API_KEY,
      rateLimit: 100, // 100 requests per hour
      timeout: 30000
    });

    // JPL Small-Body Database
    this.dataSources.set('jpl', {
      name: 'JPL Small-Body Database',
      baseUrl: 'https://ssd-api.jpl.nasa.gov',
      apiKey: process.env.JPL_API_KEY,
      rateLimit: 200, // 200 requests per hour
      timeout: 30000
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

  async fetchData(source: string, objectType: ObjectType, options: FetchOptions = {}): Promise<any[]> {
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
        default:
          throw new Error(`Unsupported data source: ${source}`);
      }
    } catch (error) {
      console.error(`Failed to fetch data from ${source}:`, error);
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
    const params = new URLSearchParams({
      format: 'json',
      command: objectType === 'planet' ? 'planets' : 'smallbodies',
      obj_data: 'YES',
      make_ephem: 'YES',
      ephem_quantities: '19', // Position and velocity
      ephem_units: 'AU-D'
    });

    if (options.limit) {
      params.append('limit', options.limit.toString());
    }

    try {
      const response: AxiosResponse = await client.get(`?${params.toString()}`);
      
      if (response.data.error) {
        throw new Error(`NASA API error: ${response.data.error}`);
      }

      return this.parseNASAResponse(response.data, objectType);
    } catch (error) {
      throw new Error(`NASA data fetch failed: ${error}`);
    }
  }

  private async fetchMPCData(client: AxiosInstance, objectType: ObjectType, options: FetchOptions): Promise<any[]> {
    if (objectType !== 'asteroid' && objectType !== 'comet') {
      return []; // MPC only handles asteroids and comets
    }

    const endpoint = objectType === 'asteroid' ? '/asteroids' : '/comets';
    const params: any = {
      limit: options.limit || 100,
      offset: options.offset || 0
    };

    if (options.dateRange) {
      params.start_date = options.dateRange.start.toISOString().split('T')[0];
      params.end_date = options.dateRange.end.toISOString().split('T')[0];
    }

    try {
      const response: AxiosResponse = await client.get(endpoint, { params });
      return this.parseMPCResponse(response.data, objectType);
    } catch (error) {
      throw new Error(`MPC data fetch failed: ${error}`);
    }
  }

  private async fetchJPLData(client: AxiosInstance, objectType: ObjectType, options: FetchOptions): Promise<any[]> {
    const endpoint = '/sbdb.api';
    const params: any = {
      'des': 'ALL',
      'fields': 'name,spk,a,e,i,w,om,q,ad,per,yr',
      'format': 'json'
    };

    if (options.limit) {
      params['limit'] = options.limit;
    }

    try {
      const response: AxiosResponse = await client.get(endpoint, { params });
      return this.parseJPLResponse(response.data, objectType);
    } catch (error) {
      throw new Error(`JPL data fetch failed: ${error}`);
    }
  }

  private parseNASAResponse(data: any, objectType: ObjectType): any[] {
    const objects: any[] = [];
    
    if (data.result && Array.isArray(data.result)) {
      for (const item of data.result) {
        objects.push({
          id: item.id || item.designation,
          name: item.name || item.designation,
          alternativeNames: item.alternate_names || [],
          type: objectType,
          coordinates: {
            rightAscension: parseFloat(item.ra) || 0,
            declination: parseFloat(item.dec) || 0,
            distance: parseFloat(item.delta) || 0
          },
          physicalProperties: {
            mass: parseFloat(item.mass) || undefined,
            radius: parseFloat(item.radius) || undefined,
            temperature: parseFloat(item.temp) || undefined
          },
          orbitalData: item.orbital_elements ? {
            semiMajorAxis: parseFloat(item.orbital_elements.a) || 0,
            eccentricity: parseFloat(item.orbital_elements.e) || 0,
            inclination: parseFloat(item.orbital_elements.i) || 0,
            orbitalPeriod: parseFloat(item.orbital_elements.per) || 0
          } : undefined,
          discoveryInfo: {
            discoveredBy: item.discoverer,
            discoveryDate: item.discovery_date ? new Date(item.discovery_date) : undefined,
            relatedMissions: item.missions || []
          },
          lastUpdated: new Date()
        });
      }
    }
    
    return objects;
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
  async checkDataSourcesHealth(): Promise<Record<string, { healthy: boolean; latency: number; error?: string }>> {
    const health: Record<string, { healthy: boolean; latency: number; error?: string }> = {};
    
    for (const [sourceId, client] of this.clients) {
      try {
        const startTime = Date.now();
        await client.get('/health', { timeout: 5000 }); // Simple health check endpoint
        const latency = Date.now() - startTime;
        
        health[sourceId] = { healthy: true, latency };
      } catch (error) {
        health[sourceId] = { 
          healthy: false, 
          latency: -1, 
          error: error instanceof Error ? error.message : 'Unknown error'
        };
      }
    }
    
    return health;
  }
}
