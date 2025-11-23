import neo4j, { Session } from 'neo4j-driver';
import { DatabaseConfig } from '../config/database';
import { CelestialObject, CelestialObjectFilter } from '@cosmic-explorer/types';
import { v4 as uuidv4 } from 'uuid';

export class CelestialObjectRepository {
  private getSession(): Session {
    const driver = DatabaseConfig.getNeo4jDriver();
    return driver.session();
  }

  /**
   * Create a new celestial object in Neo4j
   */
  async create(objectData: Omit<CelestialObject, 'id' | 'lastUpdated'>): Promise<CelestialObject> {
    const session = this.getSession();
    try {
      const id = uuidv4();
      const lastUpdated = new Date();

      const result = await session.run(
        `
        CREATE (obj:CelestialObject {
          id: $id,
          name: $name,
          alternativeNames: $alternativeNames,
          type: $type,
          classification: $classification,
          coordinates: point({x: $x, y: $y, z: $z, crs: 'cartesian-3d'}),
          rightAscension: $rightAscension,
          declination: $declination,
          distance: $distance,
          mass: $mass,
          radius: $radius,
          density: $density,
          gravity: $gravity,
          temperature: $temperature,
          luminosity: $luminosity,
          rotationPeriod: $rotationPeriod,
          spectralClass: $spectralClass,
          discoveredBy: $discoveredBy,
          discoveryDate: $discoveryDate,
          relatedMissions: $relatedMissions,
          thumbnailUrl: $thumbnailUrl,
          modelUrl: $modelUrl,
          textureUrls: $textureUrls,
          color: $color,
          brightness: $brightness,
          lastUpdated: datetime($lastUpdated)
        })
        RETURN obj
        `,
        {
          id,
          name: objectData.name,
          alternativeNames: objectData.alternativeNames,
          type: objectData.type,
          classification: objectData.classification || null,
          x: this.calculateCartesianX(objectData.coordinates),
          y: this.calculateCartesianY(objectData.coordinates),
          z: this.calculateCartesianZ(objectData.coordinates),
          rightAscension: objectData.coordinates.rightAscension,
          declination: objectData.coordinates.declination,
          distance: objectData.coordinates.distance,
          mass: objectData.physicalProperties.mass || null,
          radius: objectData.physicalProperties.radius || null,
          density: objectData.physicalProperties.density || null,
          gravity: objectData.physicalProperties.gravity || null,
          temperature: objectData.physicalProperties.temperature || null,
          luminosity: objectData.physicalProperties.luminosity || null,
          rotationPeriod: objectData.physicalProperties.rotationPeriod || null,
          spectralClass: objectData.chemicalComposition?.spectralClass || null,
          discoveredBy: objectData.discoveryInfo.discoveredBy || null,
          discoveryDate: objectData.discoveryInfo.discoveryDate || null,
          relatedMissions: objectData.discoveryInfo.relatedMissions,
          thumbnailUrl: objectData.visualizationData.thumbnailUrl,
          modelUrl: objectData.visualizationData.modelUrl || null,
          textureUrls: objectData.visualizationData.textureUrls,
          color: objectData.visualizationData.color || null,
          brightness: objectData.visualizationData.brightness || null,
          lastUpdated: lastUpdated.toISOString()
        }
      );

      const node = result.records[0].get('obj');
      return this.mapNodeToCelestialObject(node, objectData);
    } finally {
      await session.close();
    }
  }

  /**
   * Find a celestial object by ID
   */
  async findById(id: string): Promise<CelestialObject | null> {
    const session = this.getSession();
    try {
      const result = await session.run(
        `
        MATCH (obj:CelestialObject {id: $id})
        RETURN obj
        `,
        { id }
      );

      if (result.records.length === 0) {
        return null;
      }

      const node = result.records[0].get('obj');
      return this.mapNodeToCelestialObject(node);
    } finally {
      await session.close();
    }
  }

  /**
   * Find all celestial objects with optional filtering
   */
  async findAll(filter?: CelestialObjectFilter, limit: number = 50, skip: number = 0): Promise<CelestialObject[]> {
    const session = this.getSession();
    try {
      let query = 'MATCH (obj:CelestialObject)';
      const params: any = { limit, skip };
      const whereClauses: string[] = [];

      if (filter) {
        if (filter.query) {
          whereClauses.push('(obj.name CONTAINS $query OR any(alt IN obj.alternativeNames WHERE alt CONTAINS $query))');
          params.query = filter.query;
        }

        if (filter.type) {
          whereClauses.push('obj.type = $type');
          params.type = filter.type;
        }

        if (filter.minDistance !== undefined) {
          whereClauses.push('obj.distance >= $minDistance');
          params.minDistance = filter.minDistance;
        }

        if (filter.maxDistance !== undefined) {
          whereClauses.push('obj.distance <= $maxDistance');
          params.maxDistance = filter.maxDistance;
        }

        if (filter.minMass !== undefined) {
          whereClauses.push('obj.mass >= $minMass');
          params.minMass = filter.minMass;
        }

        if (filter.maxMass !== undefined) {
          whereClauses.push('obj.mass <= $maxMass');
          params.maxMass = filter.maxMass;
        }
      }

      if (whereClauses.length > 0) {
        query += ' WHERE ' + whereClauses.join(' AND ');
      }

      query += ' RETURN obj ORDER BY obj.name SKIP $skip LIMIT $limit';

      const result = await session.run(query, params);

      return result.records.map(record => this.mapNodeToCelestialObject(record.get('obj')));
    } finally {
      await session.close();
    }
  }

  /**
   * Update a celestial object
   */
  async update(id: string, updates: Partial<Omit<CelestialObject, 'id'>>): Promise<CelestialObject | null> {
    const session = this.getSession();
    try {
      const setClauses: string[] = ['obj.lastUpdated = datetime($lastUpdated)'];
      const params: any = { id, lastUpdated: new Date().toISOString() };

      if (updates.name) {
        setClauses.push('obj.name = $name');
        params.name = updates.name;
      }

      if (updates.alternativeNames) {
        setClauses.push('obj.alternativeNames = $alternativeNames');
        params.alternativeNames = updates.alternativeNames;
      }

      if (updates.type) {
        setClauses.push('obj.type = $type');
        params.type = updates.type;
      }

      if (updates.classification !== undefined) {
        setClauses.push('obj.classification = $classification');
        params.classification = updates.classification;
      }

      if (updates.coordinates) {
        setClauses.push('obj.coordinates = point({x: $x, y: $y, z: $z, crs: \'cartesian-3d\'})');
        setClauses.push('obj.rightAscension = $rightAscension');
        setClauses.push('obj.declination = $declination');
        setClauses.push('obj.distance = $distance');
        params.x = this.calculateCartesianX(updates.coordinates);
        params.y = this.calculateCartesianY(updates.coordinates);
        params.z = this.calculateCartesianZ(updates.coordinates);
        params.rightAscension = updates.coordinates.rightAscension;
        params.declination = updates.coordinates.declination;
        params.distance = updates.coordinates.distance;
      }

      if (updates.physicalProperties) {
        const props = updates.physicalProperties;
        if (props.mass !== undefined) {
          setClauses.push('obj.mass = $mass');
          params.mass = props.mass;
        }
        if (props.radius !== undefined) {
          setClauses.push('obj.radius = $radius');
          params.radius = props.radius;
        }
        if (props.density !== undefined) {
          setClauses.push('obj.density = $density');
          params.density = props.density;
        }
        if (props.gravity !== undefined) {
          setClauses.push('obj.gravity = $gravity');
          params.gravity = props.gravity;
        }
        if (props.temperature !== undefined) {
          setClauses.push('obj.temperature = $temperature');
          params.temperature = props.temperature;
        }
        if (props.luminosity !== undefined) {
          setClauses.push('obj.luminosity = $luminosity');
          params.luminosity = props.luminosity;
        }
        if (props.rotationPeriod !== undefined) {
          setClauses.push('obj.rotationPeriod = $rotationPeriod');
          params.rotationPeriod = props.rotationPeriod;
        }
      }

      const query = `
        MATCH (obj:CelestialObject {id: $id})
        SET ${setClauses.join(', ')}
        RETURN obj
      `;

      const result = await session.run(query, params);

      if (result.records.length === 0) {
        return null;
      }

      const node = result.records[0].get('obj');
      return this.mapNodeToCelestialObject(node);
    } finally {
      await session.close();
    }
  }

  /**
   * Delete a celestial object
   */
  async delete(id: string): Promise<boolean> {
    const session = this.getSession();
    try {
      const result = await session.run(
        `
        MATCH (obj:CelestialObject {id: $id})
        DETACH DELETE obj
        RETURN count(obj) as deletedCount
        `,
        { id }
      );

      const deletedCount = result.records[0].get('deletedCount').toNumber();
      return deletedCount > 0;
    } finally {
      await session.close();
    }
  }

  /**
   * Find celestial objects within a spatial radius
   */
  async findNearby(coordinates: { rightAscension: number; declination: number; distance: number }, radiusInLightYears: number, limit: number = 10): Promise<CelestialObject[]> {
    const session = this.getSession();
    try {
      const x = this.calculateCartesianX(coordinates);
      const y = this.calculateCartesianY(coordinates);
      const z = this.calculateCartesianZ(coordinates);

      const result = await session.run(
        `
        MATCH (obj:CelestialObject)
        WHERE point.distance(obj.coordinates, point({x: $x, y: $y, z: $z, crs: 'cartesian-3d'})) <= $radius
        RETURN obj, point.distance(obj.coordinates, point({x: $x, y: $y, z: $z, crs: 'cartesian-3d'})) as distance
        ORDER BY distance
        LIMIT $limit
        `,
        { x, y, z, radius: radiusInLightYears, limit }
      );

      return result.records.map(record => this.mapNodeToCelestialObject(record.get('obj')));
    } finally {
      await session.close();
    }
  }

  /**
   * Count total celestial objects with optional filter
   */
  async count(filter?: CelestialObjectFilter): Promise<number> {
    const session = this.getSession();
    try {
      let query = 'MATCH (obj:CelestialObject)';
      const params: any = {};
      const whereClauses: string[] = [];

      if (filter) {
        if (filter.query) {
          whereClauses.push('(obj.name CONTAINS $query OR any(alt IN obj.alternativeNames WHERE alt CONTAINS $query))');
          params.query = filter.query;
        }

        if (filter.type) {
          whereClauses.push('obj.type = $type');
          params.type = filter.type;
        }

        if (filter.minDistance !== undefined) {
          whereClauses.push('obj.distance >= $minDistance');
          params.minDistance = filter.minDistance;
        }

        if (filter.maxDistance !== undefined) {
          whereClauses.push('obj.distance <= $maxDistance');
          params.maxDistance = filter.maxDistance;
        }

        if (filter.minMass !== undefined) {
          whereClauses.push('obj.mass >= $minMass');
          params.minMass = filter.minMass;
        }

        if (filter.maxMass !== undefined) {
          whereClauses.push('obj.mass <= $maxMass');
          params.maxMass = filter.maxMass;
        }
      }

      if (whereClauses.length > 0) {
        query += ' WHERE ' + whereClauses.join(' AND ');
      }

      query += ' RETURN count(obj) as total';

      const result = await session.run(query, params);
      return result.records[0].get('total').toNumber();
    } finally {
      await session.close();
    }
  }

  /**
   * Convert spherical coordinates to Cartesian X
   */
  private calculateCartesianX(coords: { rightAscension: number; declination: number; distance: number }): number {
    const raRad = (coords.rightAscension * Math.PI) / 180;
    const decRad = (coords.declination * Math.PI) / 180;
    return coords.distance * Math.cos(decRad) * Math.cos(raRad);
  }

  /**
   * Convert spherical coordinates to Cartesian Y
   */
  private calculateCartesianY(coords: { rightAscension: number; declination: number; distance: number }): number {
    const raRad = (coords.rightAscension * Math.PI) / 180;
    const decRad = (coords.declination * Math.PI) / 180;
    return coords.distance * Math.cos(decRad) * Math.sin(raRad);
  }

  /**
   * Convert spherical coordinates to Cartesian Z
   */
  private calculateCartesianZ(coords: { rightAscension: number; declination: number; distance: number }): number {
    const decRad = (coords.declination * Math.PI) / 180;
    return coords.distance * Math.sin(decRad);
  }

  /**
   * Map Neo4j node to CelestialObject
   */
  private mapNodeToCelestialObject(node: any, originalData?: any): CelestialObject {
    const props = node.properties;
    
    return {
      id: props.id,
      name: props.name,
      alternativeNames: props.alternativeNames || [],
      type: props.type,
      classification: props.classification || undefined,
      coordinates: {
        rightAscension: props.rightAscension,
        declination: props.declination,
        distance: props.distance
      },
      physicalProperties: {
        mass: props.mass || undefined,
        radius: props.radius || undefined,
        density: props.density || undefined,
        gravity: props.gravity || undefined,
        temperature: props.temperature || undefined,
        luminosity: props.luminosity || undefined,
        rotationPeriod: props.rotationPeriod || undefined
      },
      chemicalComposition: originalData?.chemicalComposition || undefined,
      orbitalData: originalData?.orbitalData || undefined,
      discoveryInfo: {
        discoveredBy: props.discoveredBy || undefined,
        discoveryDate: props.discoveryDate ? new Date(props.discoveryDate) : undefined,
        relatedMissions: props.relatedMissions || []
      },
      visualizationData: {
        thumbnailUrl: props.thumbnailUrl,
        modelUrl: props.modelUrl || undefined,
        textureUrls: props.textureUrls || [],
        color: props.color || undefined,
        brightness: props.brightness || undefined
      },
      lastUpdated: new Date(props.lastUpdated)
    };
  }
}
