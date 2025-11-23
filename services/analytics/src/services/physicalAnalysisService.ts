import { CelestialObject, PhysicalProperties } from '@cosmic-explorer/types';

/**
 * Physical constants used in calculations
 */
export const PHYSICAL_CONSTANTS = {
  GRAVITATIONAL_CONSTANT: 6.67430e-11, // m³ kg⁻¹ s⁻²
  SOLAR_MASS: 1.989e30, // kg
  SOLAR_RADIUS: 6.96e8, // m
  SOLAR_LUMINOSITY: 3.828e26, // W
  EARTH_MASS: 5.972e24, // kg
  EARTH_RADIUS: 6.371e6, // m
  STEFAN_BOLTZMANN: 5.670374419e-8, // W m⁻² K⁻⁴
  SPEED_OF_LIGHT: 299792458, // m/s
} as const;

/**
 * Analysis results for physical properties
 */
export interface PhysicalAnalysisResult {
  mass: MassAnalysis;
  density: DensityAnalysis;
  gravity: GravityAnalysis;
  temperature: TemperatureAnalysis;
  luminosity: LuminosityAnalysis;
  escapeVelocity: number; // m/s
  surfaceArea: number; // m²
  volume: number; // m³
}

export interface MassAnalysis {
  value: number; // kg
  solarMasses: number;
  earthMasses: number;
  classification: 'ultra-light' | 'light' | 'moderate' | 'heavy' | 'super-massive';
}

export interface DensityAnalysis {
  value: number; // kg/m³
  waterRatio: number; // density relative to water
  classification: 'gas-giant' | 'rocky' | 'metallic' | 'ultra-dense';
}

export interface GravityAnalysis {
  surfaceGravity: number; // m/s²
  earthGravityRatio: number;
  classification: 'micro' | 'low' | 'earth-like' | 'high' | 'extreme';
}

export interface TemperatureAnalysis {
  value: number; // K
  celsius: number;
  fahrenheit: number;
  classification: 'ultra-cold' | 'cold' | 'temperate' | 'hot' | 'ultra-hot';
  habitabilityScore: number; // 0-1 scale
}

export interface LuminosityAnalysis {
  value: number; // W
  solarLuminosities: number;
  magnitude: number; // absolute magnitude
  classification: 'dim' | 'moderate' | 'bright' | 'very-bright' | 'ultra-bright';
}

/**
 * Service for analyzing physical properties of celestial objects
 */
export class PhysicalAnalysisService {
  /**
   * Perform comprehensive physical analysis of a celestial object
   */
  public analyzePhysicalProperties(object: CelestialObject): PhysicalAnalysisResult {
    const props = object.physicalProperties;
    
    if (!props.mass || !props.radius) {
      throw new Error('Mass and radius are required for physical analysis');
    }

    const mass = this.analyzeMass(props.mass);
    const density = this.analyzeDensity(props.mass, props.radius);
    const gravity = this.analyzeGravity(props.mass, props.radius);
    const temperature = this.analyzeTemperature(props.temperature);
    const luminosity = this.analyzeLuminosity(props.luminosity);
    
    const escapeVelocity = this.calculateEscapeVelocity(props.mass, props.radius);
    const surfaceArea = this.calculateSurfaceArea(props.radius);
    const volume = this.calculateVolume(props.radius);

    return {
      mass,
      density,
      gravity,
      temperature,
      luminosity,
      escapeVelocity,
      surfaceArea,
      volume
    };
  }

  /**
   * Analyze mass properties and classification
   */
  public analyzeMass(massKg: number): MassAnalysis {
    const solarMasses = massKg / PHYSICAL_CONSTANTS.SOLAR_MASS;
    const earthMasses = massKg / PHYSICAL_CONSTANTS.EARTH_MASS;

    let classification: MassAnalysis['classification'];
    if (solarMasses > 100) {
      classification = 'super-massive';
    } else if (solarMasses > 8) {
      classification = 'heavy';
    } else if (solarMasses > 0.1) {
      classification = 'moderate';
    } else if (earthMasses > 0.1) {
      classification = 'light';
    } else {
      classification = 'ultra-light';
    }

    return {
      value: massKg,
      solarMasses,
      earthMasses,
      classification
    };
  }

  /**
   * Calculate and analyze density
   */
  public analyzeDensity(massKg: number, radiusKm: number): DensityAnalysis {
    const radiusM = radiusKm * 1000;
    const volume = (4/3) * Math.PI * Math.pow(radiusM, 3);
    const density = massKg / volume;
    const waterRatio = density / 1000; // water density = 1000 kg/m³

    let classification: DensityAnalysis['classification'];
    if (density < 2000) {
      classification = 'gas-giant';
    } else if (density < 6000) {
      classification = 'rocky';
    } else if (density < 15000) {
      classification = 'metallic';
    } else {
      classification = 'ultra-dense';
    }

    return {
      value: density,
      waterRatio,
      classification
    };
  }

  /**
   * Calculate and analyze gravitational effects
   */
  public analyzeGravity(massKg: number, radiusKm: number): GravityAnalysis {
    const radiusM = radiusKm * 1000;
    const surfaceGravity = (PHYSICAL_CONSTANTS.GRAVITATIONAL_CONSTANT * massKg) / Math.pow(radiusM, 2);
    const earthGravityRatio = surfaceGravity / 9.81; // Earth's surface gravity

    let classification: GravityAnalysis['classification'];
    if (earthGravityRatio < 0.1) {
      classification = 'micro';
    } else if (earthGravityRatio < 0.5) {
      classification = 'low';
    } else if (earthGravityRatio < 2) {
      classification = 'earth-like';
    } else if (earthGravityRatio < 10) {
      classification = 'high';
    } else {
      classification = 'extreme';
    }

    return {
      surfaceGravity,
      earthGravityRatio,
      classification
    };
  }

  /**
   * Analyze temperature properties
   */
  public analyzeTemperature(temperatureK?: number): TemperatureAnalysis {
    if (!temperatureK) {
      return {
        value: 0,
        celsius: -273.15,
        fahrenheit: -459.67,
        classification: 'ultra-cold',
        habitabilityScore: 0
      };
    }

    const celsius = temperatureK - 273.15;
    const fahrenheit = celsius * 9/5 + 32;

    let classification: TemperatureAnalysis['classification'];
    if (temperatureK < 100) {
      classification = 'ultra-cold';
    } else if (temperatureK < 200) {
      classification = 'cold';
    } else if (temperatureK < 400) {
      classification = 'temperate';
    } else if (temperatureK < 1000) {
      classification = 'hot';
    } else {
      classification = 'ultra-hot';
    }

    // Calculate habitability score (0-1) based on temperature
    // Optimal range: 250K - 320K (roughly -23°C to 47°C)
    const optimalMin = 250;
    const optimalMax = 320;
    let habitabilityScore = 0;
    
    if (temperatureK >= optimalMin && temperatureK <= optimalMax) {
      habitabilityScore = 1;
    } else if (temperatureK < optimalMin) {
      habitabilityScore = Math.max(0, (temperatureK - 100) / (optimalMin - 100));
    } else {
      habitabilityScore = Math.max(0, (500 - temperatureK) / (500 - optimalMax));
    }

    return {
      value: temperatureK,
      celsius,
      fahrenheit,
      classification,
      habitabilityScore
    };
  }

  /**
   * Analyze luminosity properties
   */
  public analyzeLuminosity(luminosityW?: number): LuminosityAnalysis {
    if (!luminosityW) {
      return {
        value: 0,
        solarLuminosities: 0,
        magnitude: Infinity,
        classification: 'dim'
      };
    }

    const solarLuminosities = luminosityW / PHYSICAL_CONSTANTS.SOLAR_LUMINOSITY;
    
    // Calculate absolute magnitude using the formula: M = -2.5 * log10(L/L_sun) + 4.83
    const magnitude = -2.5 * Math.log10(solarLuminosities) + 4.83;

    let classification: LuminosityAnalysis['classification'];
    if (solarLuminosities < 0.01) {
      classification = 'dim';
    } else if (solarLuminosities < 1) {
      classification = 'moderate';
    } else if (solarLuminosities < 100) {
      classification = 'bright';
    } else if (solarLuminosities < 10000) {
      classification = 'very-bright';
    } else {
      classification = 'ultra-bright';
    }

    return {
      value: luminosityW,
      solarLuminosities,
      magnitude,
      classification
    };
  }

  /**
   * Calculate escape velocity
   */
  public calculateEscapeVelocity(massKg: number, radiusKm: number): number {
    const radiusM = radiusKm * 1000;
    return Math.sqrt(2 * PHYSICAL_CONSTANTS.GRAVITATIONAL_CONSTANT * massKg / radiusM);
  }

  /**
   * Calculate surface area
   */
  public calculateSurfaceArea(radiusKm: number): number {
    const radiusM = radiusKm * 1000;
    return 4 * Math.PI * Math.pow(radiusM, 2);
  }

  /**
   * Calculate volume
   */
  public calculateVolume(radiusKm: number): number {
    const radiusM = radiusKm * 1000;
    return (4/3) * Math.PI * Math.pow(radiusM, 3);
  }

  /**
   * Calculate gravitational force between two objects
   */
  public calculateGravitationalForce(mass1Kg: number, mass2Kg: number, distanceM: number): number {
    return (PHYSICAL_CONSTANTS.GRAVITATIONAL_CONSTANT * mass1Kg * mass2Kg) / Math.pow(distanceM, 2);
  }

  /**
   * Calculate tidal force effects
   */
  public calculateTidalForce(primaryMass: number, secondaryMass: number, distance: number, radius: number): number {
    // Simplified tidal force calculation
    const G = PHYSICAL_CONSTANTS.GRAVITATIONAL_CONSTANT;
    return (2 * G * primaryMass * radius) / Math.pow(distance, 3);
  }
}