import { CelestialObject, ObjectType, Coordinates, PhysicalProperties, OrbitalData, ChemicalComposition } from '@cosmic-explorer/types';

interface RawCelestialData {
  id: string;
  name: string;
  alternativeNames?: string[];
  type?: string;
  coordinates?: {
    ra?: string;
    dec?: string;
    distance?: string;
    rightAscension?: number;
    declination?: number;
  };
  physicalProperties?: {
    mass?: string | number;
    radius?: string | number;
    density?: string | number;
    gravity?: string | number;
    temperature?: string | number;
    luminosity?: string | number;
    rotationPeriod?: string | number;
  };
  orbitalData?: {
    a?: string | number; // semi-major axis
    e?: string | number; // eccentricity
    i?: string | number; // inclination
    per?: string | number; // period
    w?: string | number; // argument of periapsis
    om?: string | number; // longitude of ascending node
    q?: string | number; // periapsis distance
    ad?: string | number; // apoapsis distance
  };
  chemicalComposition?: {
    elements?: Array<{ element: string; percentage: string | number }>;
    atmosphere?: {
      elements?: Array<{ element: string; percentage: string | number }>;
      pressure?: string | number;
      density?: string | number;
    };
  };
  discoveryInfo?: {
    discoverer?: string;
    discovery_date?: string | Date;
    missions?: string[];
  };
  [key: string]: any;
}

export class DataTransformer {
  private typeMapping: Record<string, ObjectType> = {
    'planet': 'planet',
    'star': 'star',
    'galaxy': 'galaxy',
    'nebula': 'nebula',
    'comet': 'comet',
    'asteroid': 'asteroid',
    'black_hole': 'black_hole',
    'quasar': 'quasar',
    'moon': 'moon',
    'dwarf_planet': 'dwarf_planet',
    'minor planet': 'asteroid',
    'dwarf-planet': 'dwarf_planet',
    'planetoid': 'dwarf_planet'
  };

  async transform(rawData: any[], targetType: ObjectType): Promise<CelestialObject[]> {
    const transformedObjects: CelestialObject[] = [];

    for (const rawItem of rawData) {
      try {
        const transformed = await this.transformSingleObject(rawItem, targetType);
        if (transformed) {
          transformedObjects.push(transformed);
        }
      } catch (error) {
        console.error(`Failed to transform object ${rawItem.id || rawItem.name}:`, error);
        // Continue processing other objects even if one fails
      }
    }

    return transformedObjects;
  }

  private async transformSingleObject(rawItem: RawCelestialData, targetType: ObjectType): Promise<CelestialObject | null> {
    // Validate required fields
    if (!rawItem.id && !rawItem.name) {
      console.warn('Object missing required id or name:', rawItem);
      return null;
    }

    // Generate ID if not provided
    const id = rawItem.id || this.generateId(rawItem.name);

    // Transform coordinates
    const coordinates = this.transformCoordinates(rawItem.coordinates);

    // Transform physical properties
    const physicalProperties = this.transformPhysicalProperties(rawItem.physicalProperties);

    // Transform orbital data
    const orbitalData = this.transformOrbitalData(rawItem.orbitalData);

    // Transform chemical composition
    const chemicalComposition = this.transformChemicalComposition(rawItem.chemicalComposition);

    // Transform discovery info
    const discoveryInfo = this.transformDiscoveryInfo(rawItem.discoveryInfo);

    // Determine object type
    const objectType = this.determineObjectType(targetType, rawItem.type);

    // Create visualization data
    const visualizationData = this.createVisualizationData(rawItem, objectType);

    const celestialObject: CelestialObject = {
      id,
      name: rawItem.name || 'Unknown Object',
      alternativeNames: this.transformAlternativeNames(rawItem.alternativeNames),
      type: objectType,
      classification: rawItem.classification || this.generateClassification(objectType, physicalProperties),
      coordinates,
      physicalProperties,
      chemicalComposition,
      orbitalData,
      discoveryInfo,
      visualizationData,
      lastUpdated: new Date()
    };

    // Validate the transformed object
    if (!this.validateCelestialObject(celestialObject)) {
      console.warn(`Transformed object failed validation: ${id}`);
      return null;
    }

    return celestialObject;
  }

  private transformCoordinates(rawCoords?: any): Coordinates {
    if (!rawCoords) {
      // Default coordinates if not provided
      return {
        rightAscension: 0,
        declination: 0,
        distance: 0
      };
    }

    const rightAscension = this.parseNumber(
      rawCoords.rightAscension || rawCoords.ra || 0
    ) ?? 0;

    const declination = this.parseNumber(
      rawCoords.declination || rawCoords.dec || 0
    ) ?? 0;

    const distance = this.parseNumber(
      rawCoords.distance || 0
    ) ?? 0;

    return {
      rightAscension,
      declination,
      distance
    };
  }

  private transformPhysicalProperties(rawProps?: any): PhysicalProperties {
    if (!rawProps) {
      return {};
    }

    return {
      mass: this.parseNumber(rawProps.mass),
      radius: this.parseNumber(rawProps.radius),
      density: this.parseNumber(rawProps.density),
      gravity: this.parseNumber(rawProps.gravity),
      temperature: this.parseNumber(rawProps.temperature),
      luminosity: this.parseNumber(rawProps.luminosity),
      rotationPeriod: this.parseNumber(rawProps.rotationPeriod)
    };
  }

  private transformOrbitalData(rawOrbital?: any): OrbitalData | undefined {
    if (!rawOrbital) {
      return undefined;
    }

    const semiMajorAxis = this.parseNumber(rawOrbital.a || rawOrbital.semiMajorAxis);
    const eccentricity = this.parseNumber(rawOrbital.e || rawOrbital.eccentricity);
    const inclination = this.parseNumber(rawOrbital.i || rawOrbital.inclination);
    const orbitalPeriod = this.parseNumber(rawOrbital.per || rawOrbital.orbitalPeriod);

    if (!semiMajorAxis || !eccentricity || !inclination || !orbitalPeriod) {
      return undefined;
    }

    return {
      semiMajorAxis,
      eccentricity,
      inclination,
      orbitalPeriod,
      periapsis: this.parseNumber(rawOrbital.q || rawOrbital.periapsis),
      apoapsis: this.parseNumber(rawOrbital.ad || rawOrbital.apoapsis)
    };
  }

  private transformChemicalComposition(rawChem?: any): ChemicalComposition | undefined {
    if (!rawChem) {
      return undefined;
    }

    const elements = this.transformElements(rawChem.elements);
    const atmosphere = rawChem.atmosphere ? {
      elements: this.transformElements(rawChem.atmosphere.elements),
      pressure: this.parseNumber(rawChem.atmosphere.pressure),
      density: this.parseNumber(rawChem.atmosphere.density)
    } : undefined;

    if (elements.length === 0 && !atmosphere) {
      return undefined;
    }

    return {
      elements,
      atmosphere,
      spectralClass: rawChem.spectralClass
    };
  }

  private transformElements(rawElements?: any[]): Array<{ element: string; percentage: number }> {
    if (!rawElements || !Array.isArray(rawElements)) {
      return [];
    }

    return rawElements
      .filter(elem => elem && elem.element)
      .map(elem => ({
        element: elem.element,
        percentage: this.parseNumber(elem.percentage) || 0
      }))
      .filter(elem => elem.percentage >= 0 && elem.percentage <= 100);
  }

  private transformDiscoveryInfo(rawDiscovery?: any): any {
    if (!rawDiscovery) {
      return {
        discoveredBy: undefined,
        discoveryDate: undefined,
        relatedMissions: []
      };
    }

    return {
      discoveredBy: rawDiscovery.discoverer || rawDiscovery.discoveredBy,
      discoveryDate: rawDiscovery.discovery_date || rawDiscovery.discoveryDate 
        ? new Date(rawDiscovery.discovery_date || rawDiscovery.discoveryDate) 
        : undefined,
      relatedMissions: Array.isArray(rawDiscovery.missions) ? rawDiscovery.missions : []
    };
  }

  private transformAlternativeNames(rawNames?: any): string[] {
    if (!rawNames) {
      return [];
    }

    if (typeof rawNames === 'string') {
      return rawNames.split(',').map(name => name.trim()).filter(name => name.length > 0);
    }

    if (Array.isArray(rawNames)) {
      return rawNames.filter(name => typeof name === 'string' && name.length > 0);
    }

    return [];
  }

  private determineObjectType(targetType: ObjectType, rawType?: string): ObjectType {
    if (!rawType) {
      return targetType;
    }

    const normalizedType = rawType.toLowerCase().trim();
    return this.typeMapping[normalizedType] || targetType;
  }

  private createVisualizationData(rawItem: RawCelestialData, objectType: ObjectType): any {
    // Generate visualization data based on object type and available data
    const colorMap: Record<ObjectType, string> = {
      'planet': '#4169E1',
      'star': '#FFD700',
      'galaxy': '#FF69B4',
      'nebula': '#9370DB',
      'comet': '#E0FFFF',
      'asteroid': '#696969',
      'black_hole': '#000000',
      'quasar': '#FF4500',
      'moon': '#C0C0C0',
      'dwarf_planet': '#8B7355'
    };

    return {
      thumbnailUrl: rawItem.thumbnail_url || rawItem.imageUrl || `/api/images/${rawItem.id}/thumbnail`,
      modelUrl: rawItem.model_3d_url || undefined,
      textureUrls: rawItem.texture_urls || [],
      color: rawItem.color || colorMap[objectType] || '#FFFFFF',
      brightness: this.parseNumber(rawItem.brightness) || 1.0
    };
  }

  private generateClassification(objectType: ObjectType, physicalProperties: PhysicalProperties): string {
    // Generate classification based on object type and properties
    switch (objectType) {
      case 'star':
        if (physicalProperties.luminosity) {
          return physicalProperties.luminosity > 100 ? 'Giant Star' : 'Main Sequence Star';
        }
        return 'Star';
      case 'planet':
        if (physicalProperties.mass && physicalProperties.mass < 0.002) { // Earth masses
          return 'Terrestrial Planet';
        }
        return 'Gas Giant';
      case 'galaxy':
        return 'Spiral Galaxy'; // Default classification
      default:
        return objectType.charAt(0).toUpperCase() + objectType.slice(1).replace('_', ' ');
    }
  }

  private generateId(name: string): string {
    // Generate a consistent ID from name
    return name.toLowerCase()
      .replace(/[^a-z0-9]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
  }

  private parseNumber(value: any): number | undefined {
    if (typeof value === 'number') {
      return isNaN(value) ? undefined : value;
    }

    if (typeof value === 'string') {
      const parsed = parseFloat(value.replace(/[^0-9.-]/g, ''));
      return isNaN(parsed) ? undefined : parsed;
    }

    return undefined;
  }

  private validateCelestialObject(obj: CelestialObject): boolean {
    // Basic validation
    if (!obj.id || !obj.name) {
      return false;
    }

    if (!obj.coordinates) {
      return false;
    }

    // Validate coordinates
    if (typeof obj.coordinates.rightAscension !== 'number' ||
        typeof obj.coordinates.declination !== 'number' ||
        typeof obj.coordinates.distance !== 'number') {
      return false;
    }

    // Validate right ascension (0-360 degrees)
    if (obj.coordinates.rightAscension < 0 || obj.coordinates.rightAscension >= 360) {
      return false;
    }

    // Validate declination (-90 to +90 degrees)
    if (obj.coordinates.declination < -90 || obj.coordinates.declination > 90) {
      return false;
    }

    // Validate distance (must be non-negative)
    if (obj.coordinates.distance < 0) {
      return false;
    }

    return true;
  }

  // Data normalization methods
  normalizeCoordinates(coords: Coordinates): Coordinates {
    // Normalize right ascension to 0-360 range
    let { rightAscension, declination, distance } = coords;
    
    rightAscension = rightAscension % 360;
    if (rightAscension < 0) {
      rightAscension += 360;
    }

    // Clamp declination to -90 to +90
    declination = Math.max(-90, Math.min(90, declination));

    // Ensure distance is non-negative
    distance = Math.max(0, distance);

    return { rightAscension, declination, distance };
  }

  // Data enrichment methods
  async enrichWithAdditionalData(object: CelestialObject): Promise<CelestialObject> {
    // This could be extended to fetch additional data from other sources
    // For now, just return the object as-is
    return object;
  }
}
