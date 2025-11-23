import { CelestialObject } from '@cosmic-explorer/types';
import { DatabaseConfig } from '../config/database';
import neo4j from 'neo4j-driver';

export class CatalogService {
  async getCelestialObjects(filter?: any, pagination?: any) {
    const session = DatabaseConfig.getNeo4jSession();
    
    try {
      const offset = pagination?.offset || 0;
      const limit = pagination?.limit || 50;
      
      // Build query based on filter
      let whereClause = '';
      const params: any = {
        offset: neo4j.int(offset),
        limit: neo4j.int(limit)
      };

      if (filter) {
        const conditions: string[] = [];
        
        if (filter.query) {
          conditions.push('toLower(obj.name) CONTAINS toLower($query)');
          params.query = filter.query;
        }
        
        if (filter.types?.length) {
          conditions.push('obj.type IN $types');
          params.types = filter.types;
        }
        
        if (filter.coordinates) {
          if (filter.coordinates.minRa !== undefined) {
            conditions.push('obj.rightAscension >= $minRa');
            params.minRa = filter.coordinates.minRa;
          }
          if (filter.coordinates.maxRa !== undefined) {
            conditions.push('obj.rightAscension <= $maxRa');
            params.maxRa = filter.coordinates.maxRa;
          }
          if (filter.coordinates.minDec !== undefined) {
            conditions.push('obj.declination >= $minDec');
            params.minDec = filter.coordinates.minDec;
          }
          if (filter.coordinates.maxDec !== undefined) {
            conditions.push('obj.declination <= $maxDec');
            params.maxDec = filter.coordinates.maxDec;
          }
        }
        
        if (conditions.length > 0) {
          whereClause = `WHERE ${conditions.join(' AND ')}`;
        }
      }

      // Get total count
      const countQuery = `
        MATCH (obj:CelestialObject)
        ${whereClause}
        RETURN count(obj) as total
      `;
      
      const countResult = await session.run(countQuery, params);
      const total = countResult.records[0]?.get('total')?.toNumber() || 0;

      // Get objects
      const objectsQuery = `
        MATCH (obj:CelestialObject)
        ${whereClause}
        RETURN obj
        ORDER BY obj.name
        SKIP $offset
        LIMIT $limit
      `;
      
      const objectsResult = await session.run(objectsQuery, params);
      const objects = objectsResult.records.map(record => 
        this.mapNeo4jNodeToCelestialObject(record.get('obj'))
      );

      return {
        objects,
        total,
        hasMore: offset + limit < total
      };
    } finally {
      await session.close();
    }
  }

  async getCelestialObjectById(id: string): Promise<CelestialObject | null> {
    const session = DatabaseConfig.getNeo4jSession();
    
    try {
      const query = `
        MATCH (obj:CelestialObject {id: $id})
        RETURN obj
      `;
      
      const result = await session.run(query, { id });
      
      if (result.records.length === 0) {
        return null;
      }
      
      return this.mapNeo4jNodeToCelestialObject(result.records[0].get('obj'));
    } finally {
      await session.close();
    }
  }

  async searchCelestialObjects(query: string, limit: number = 10): Promise<CelestialObject[]> {
    const session = DatabaseConfig.getNeo4jSession();
    
    try {
      const searchQuery = `
        MATCH (obj:CelestialObject)
        WHERE toLower(obj.name) CONTAINS toLower($query)
           OR any(name IN obj.alternativeNames WHERE toLower(name) CONTAINS toLower($query))
        RETURN obj
        ORDER BY 
          CASE WHEN toLower(obj.name) STARTS WITH toLower($query) THEN 0 ELSE 1 END,
          obj.name
        LIMIT $limit
      `;
      
      const result = await session.run(searchQuery, { 
        query, 
        limit: neo4j.int(limit) 
      });
      
      return result.records.map(record => 
        this.mapNeo4jNodeToCelestialObject(record.get('obj'))
      );
    } finally {
      await session.close();
    }
  }

  async getCatalogStats() {
    const session = DatabaseConfig.getNeo4jSession();
    
    try {
      // Get total objects
      const totalQuery = `
        MATCH (obj:CelestialObject)
        RETURN count(obj) as total
      `;
      
      const totalResult = await session.run(totalQuery);
      const totalObjects = totalResult.records[0]?.get('total')?.toNumber() || 0;

      // Get objects by type
      const typeQuery = `
        MATCH (obj:CelestialObject)
        RETURN obj.type as type, count(obj) as count
        ORDER BY count DESC
      `;
      
      const typeResult = await session.run(typeQuery);
      const objectsByType = typeResult.records.map(record => ({
        type: record.get('type'),
        count: record.get('count').toNumber()
      }));

      // Get recently discovered objects
      const recentQuery = `
        MATCH (obj:CelestialObject)
        WHERE obj.discoveryDate IS NOT NULL
        RETURN obj
        ORDER BY obj.discoveryDate DESC
        LIMIT 5
      `;
      
      const recentResult = await session.run(recentQuery);
      const recentlyDiscovered = recentResult.records.map(record => 
        this.mapNeo4jNodeToCelestialObject(record.get('obj'))
      );

      return {
        totalObjects,
        objectsByType,
        recentlyDiscovered,
        mostViewed: [] // Would need view tracking implementation
      };
    } finally {
      await session.close();
    }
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
}