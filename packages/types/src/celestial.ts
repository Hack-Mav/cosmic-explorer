import { Coordinates, ObjectType } from './common';

export interface PhysicalProperties {
  mass?: number; // in kg
  radius?: number; // in km
  density?: number; // in kg/m³
  gravity?: number; // in m/s²
  temperature?: number; // in Kelvin
  luminosity?: number; // in watts
  rotationPeriod?: number; // in hours
}

export interface ElementComposition {
  element: string;
  percentage: number;
}

export interface AtmosphericComposition {
  elements: ElementComposition[];
  pressure?: number; // in Pa
  density?: number; // in kg/m³
}

export interface ChemicalComposition {
  elements: ElementComposition[];
  atmosphere?: AtmosphericComposition;
  spectralClass?: string;
}

export interface OrbitalData {
  semiMajorAxis: number; // in AU
  eccentricity: number;
  inclination: number; // in degrees
  orbitalPeriod: number; // in days
  periapsis?: number; // in AU
  apoapsis?: number; // in AU
}

export interface DiscoveryInfo {
  discoveredBy?: string;
  discoveryDate?: Date;
  relatedMissions: string[];
}

export interface VisualizationData {
  thumbnailUrl: string;
  modelUrl?: string;
  textureUrls: string[];
  color?: string;
  brightness?: number;
}

export interface CelestialObject {
  id: string;
  name: string;
  alternativeNames: string[];
  type: ObjectType;
  classification?: string;
  coordinates: Coordinates;
  physicalProperties: PhysicalProperties;
  chemicalComposition?: ChemicalComposition;
  orbitalData?: OrbitalData;
  discoveryInfo: DiscoveryInfo;
  visualizationData: VisualizationData;
  lastUpdated: Date;
}

export interface CelestialObjectFilter {
  query?: string;
  type?: ObjectType;
  minDistance?: number;
  maxDistance?: number;
  minMass?: number;
  maxMass?: number;
  discoveryDateRange?: {
    start: Date;
    end: Date;
  };
}

export interface Position {
  objectId: string;
  coordinates: Coordinates;
  timestamp: Date;
  velocity?: {
    x: number;
    y: number;
    z: number;
  };
}