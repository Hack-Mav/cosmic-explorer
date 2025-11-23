import { Position3D } from '@cosmic-explorer/types';

/**
 * Data overlay types for visualization
 */
export type OverlayType = 'radiation_belt' | 'magnetic_field' | 'temperature_map' | 'gravitational_field' | 'atmospheric_density';

/**
 * 3D grid point for overlay data
 */
export interface GridPoint3D {
  position: Position3D;
  value: number;
  intensity: number; // 0-1 for visualization
  metadata?: Record<string, any>;
}

/**
 * Radiation belt data structure
 */
export interface RadiationBeltData {
  innerBelt: RadiationBeltZone;
  outerBelt: RadiationBeltZone;
  slotRegion: RadiationBeltZone;
  particleFlux: ParticleFluxData[];
}

export interface RadiationBeltZone {
  innerRadius: number; // km from center
  outerRadius: number; // km from center
  peakRadius: number; // km from center
  intensity: number; // particles/cm²/s
  particleType: 'electron' | 'proton' | 'alpha';
  energyRange: { min: number; max: number }; // MeV
}

export interface ParticleFluxData {
  radius: number; // km from center
  latitude: number; // degrees
  longitude: number; // degrees
  electronFlux: number; // particles/cm²/s
  protonFlux: number; // particles/cm²/s
  energySpectrum: EnergyBin[];
}

export interface EnergyBin {
  energyMeV: number;
  flux: number; // particles/cm²/s/MeV
}

/**
 * Magnetic field data structure
 */
export interface MagneticFieldData {
  fieldLines: MagneticFieldLine[];
  fieldStrength: GridPoint3D[];
  dipoleMoment: number; // A⋅m²
  tiltAngle: number; // degrees
  fieldType: 'dipole' | 'quadrupole' | 'complex';
}

export interface MagneticFieldLine {
  points: Position3D[];
  fieldStrength: number[]; // Tesla at each point
  closed: boolean; // whether field line is closed
  type: 'open' | 'closed' | 'reconnection';
}

/**
 * Temperature map data structure
 */
export interface TemperatureMapData {
  surfaceTemperature: GridPoint3D[];
  atmosphericLayers?: AtmosphericLayer[];
  thermalEmission: ThermalEmissionData[];
  heatSources: HeatSource[];
}

export interface AtmosphericLayer {
  altitude: number; // km above surface
  temperature: number; // K
  pressure: number; // Pa
  density: number; // kg/m³
  composition: { [element: string]: number }; // percentage
}

export interface ThermalEmissionData {
  wavelength: number; // micrometers
  intensity: number; // W/m²/sr/μm
  position: Position3D;
  temperature: number; // K (blackbody equivalent)
}

export interface HeatSource {
  position: Position3D;
  power: number; // W
  type: 'radioactive' | 'tidal' | 'solar' | 'volcanic' | 'impact';
  radius: number; // km (influence radius)
}

/**
 * Overlay generation parameters
 */
export interface OverlayGenerationParams {
  resolution: number; // grid points per dimension
  bounds: {
    min: Position3D;
    max: Position3D;
  };
  timeStep?: number; // for time-dependent overlays
  physicalParams?: Record<string, number>;
}

/**
 * Generated overlay result
 */
export interface OverlayResult {
  type: OverlayType;
  data: GridPoint3D[];
  metadata: {
    resolution: number;
    bounds: { min: Position3D; max: Position3D };
    generatedAt: Date;
    dataRange: { min: number; max: number };
    units: string;
    colorScale: ColorScale;
  };
  additionalData?: any;
}

export interface ColorScale {
  type: 'linear' | 'logarithmic' | 'custom';
  colors: ColorStop[];
  range: { min: number; max: number };
}

export interface ColorStop {
  value: number; // 0-1 normalized
  color: { r: number; g: number; b: number; a: number };
}

/**
 * Service for generating data overlays for visualization
 */
export class DataOverlayService {
  /**
   * Generate radiation belt visualization data
   */
  public generateRadiationBeltOverlay(
    planetMass: number, // kg
    planetRadius: number, // km
    magneticMoment: number, // A⋅m²
    params: OverlayGenerationParams
  ): OverlayResult {
    const gridPoints: GridPoint3D[] = [];
    const { resolution, bounds } = params;
    
    // Van Allen belt parameters (Earth-like scaling)
    const earthMass = 5.972e24;
    const earthRadius = 6371;
    const scaleFactor = Math.sqrt(planetMass / earthMass) * (planetRadius / earthRadius);
    
    // Inner belt: 1.2 - 3.0 planetary radii
    const innerBeltInner = 1.2 * planetRadius * scaleFactor;
    const innerBeltOuter = 3.0 * planetRadius * scaleFactor;
    const innerBeltPeak = 1.5 * planetRadius * scaleFactor;
    
    // Outer belt: 3.0 - 10.0 planetary radii
    const outerBeltInner = 3.0 * planetRadius * scaleFactor;
    const outerBeltOuter = 10.0 * planetRadius * scaleFactor;
    const outerBeltPeak = 4.5 * planetRadius * scaleFactor;
    
    // Generate grid
    for (let i = 0; i < resolution; i++) {
      for (let j = 0; j < resolution; j++) {
        for (let k = 0; k < resolution; k++) {
          const x = bounds.min.x + (bounds.max.x - bounds.min.x) * i / (resolution - 1);
          const y = bounds.min.y + (bounds.max.y - bounds.min.y) * j / (resolution - 1);
          const z = bounds.min.z + (bounds.max.z - bounds.min.z) * k / (resolution - 1);
          
          const radius = Math.sqrt(x * x + y * y + z * z) / 1000; // Convert to km
          const latitude = Math.asin(z / (radius * 1000)) * 180 / Math.PI;
          
          let intensity = 0;
          
          // Inner belt contribution
          if (radius >= innerBeltInner && radius <= innerBeltOuter) {
            const innerFactor = this.calculateBeltIntensity(radius, innerBeltInner, innerBeltOuter, innerBeltPeak);
            const latitudeFactor = Math.exp(-Math.pow(latitude / 30, 2)); // Concentrated near equator
            intensity += innerFactor * latitudeFactor * 1e6; // particles/cm²/s
          }
          
          // Outer belt contribution
          if (radius >= outerBeltInner && radius <= outerBeltOuter) {
            const outerFactor = this.calculateBeltIntensity(radius, outerBeltInner, outerBeltOuter, outerBeltPeak);
            const latitudeFactor = Math.exp(-Math.pow(latitude / 45, 2)); // Slightly broader
            intensity += outerFactor * latitudeFactor * 5e5; // particles/cm²/s
          }
          
          // Magnetic field dependency
          const magneticFactor = Math.pow(magneticMoment / 8e22, 0.5); // Earth's magnetic moment
          intensity *= magneticFactor;
          
          if (intensity > 1e3) { // Only include significant radiation
            gridPoints.push({
              position: { x, y, z },
              value: intensity,
              intensity: Math.min(1, Math.log10(intensity / 1e3) / 4), // Logarithmic scaling
              metadata: {
                radius,
                latitude,
                beltType: radius < outerBeltInner ? 'inner' : 'outer'
              }
            });
          }
        }
      }
    }
    
    const dataRange = this.calculateDataRange(gridPoints);
    
    return {
      type: 'radiation_belt',
      data: gridPoints,
      metadata: {
        resolution,
        bounds,
        generatedAt: new Date(),
        dataRange,
        units: 'particles/cm²/s',
        colorScale: this.createRadiationColorScale()
      },
      additionalData: {
        innerBelt: { innerRadius: innerBeltInner, outerRadius: innerBeltOuter, peakRadius: innerBeltPeak },
        outerBelt: { innerRadius: outerBeltInner, outerRadius: outerBeltOuter, peakRadius: outerBeltPeak }
      }
    };
  }

  /**
   * Generate magnetic field visualization data
   */
  public generateMagneticFieldOverlay(
    planetMass: number, // kg
    planetRadius: number, // km
    magneticMoment: number, // A⋅m²
    tiltAngle: number, // degrees
    params: OverlayGenerationParams
  ): OverlayResult {
    const gridPoints: GridPoint3D[] = [];
    const fieldLines: MagneticFieldLine[] = [];
    const { resolution, bounds } = params;
    
    // Dipole field parameters
    const mu0 = 4 * Math.PI * 1e-7; // Permeability of free space
    const planetRadiusM = planetRadius * 1000;
    
    // Generate field strength grid
    for (let i = 0; i < resolution; i++) {
      for (let j = 0; j < resolution; j++) {
        for (let k = 0; k < resolution; k++) {
          const x = bounds.min.x + (bounds.max.x - bounds.min.x) * i / (resolution - 1);
          const y = bounds.min.y + (bounds.max.y - bounds.min.y) * j / (resolution - 1);
          const z = bounds.min.z + (bounds.max.z - bounds.min.z) * k / (resolution - 1);
          
          const r = Math.sqrt(x * x + y * y + z * z);
          
          if (r > planetRadiusM) { // Outside the planet
            const fieldStrength = this.calculateDipoleFieldStrength(
              { x, y, z },
              magneticMoment,
              tiltAngle
            );
            
            if (fieldStrength > 1e-12) { // Only include significant field
              gridPoints.push({
                position: { x, y, z },
                value: fieldStrength,
                intensity: Math.min(1, Math.log10(fieldStrength / 1e-9) / 6), // Logarithmic scaling
                metadata: {
                  radius: r / 1000, // km
                  fieldType: 'dipole'
                }
              });
            }
          }
        }
      }
    }
    
    // Generate field lines
    const numFieldLines = 20;
    for (let i = 0; i < numFieldLines; i++) {
      const latitude = -80 + (160 * i / (numFieldLines - 1)); // -80° to +80°
      const fieldLine = this.traceFieldLine(
        planetRadiusM,
        latitude,
        magneticMoment,
        tiltAngle,
        100 // max steps
      );
      fieldLines.push(fieldLine);
    }
    
    const dataRange = this.calculateDataRange(gridPoints);
    
    return {
      type: 'magnetic_field',
      data: gridPoints,
      metadata: {
        resolution,
        bounds,
        generatedAt: new Date(),
        dataRange,
        units: 'Tesla',
        colorScale: this.createMagneticFieldColorScale()
      },
      additionalData: {
        fieldLines,
        dipoleMoment: magneticMoment,
        tiltAngle
      }
    };
  }

  /**
   * Generate temperature map visualization data
   */
  public generateTemperatureMapOverlay(
    planetRadius: number, // km
    solarDistance: number, // AU
    albedo: number, // 0-1
    atmospherePresent: boolean,
    params: OverlayGenerationParams
  ): OverlayResult {
    const gridPoints: GridPoint3D[] = [];
    const { resolution, bounds } = params;
    
    // Solar constants
    const solarLuminosity = 3.828e26; // W
    const au = 1.496e11; // m
    const stefanBoltzmann = 5.670374419e-8; // W m⁻² K⁻⁴
    
    // Calculate solar flux at planet's distance
    const solarFlux = solarLuminosity / (4 * Math.PI * Math.pow(solarDistance * au, 2));
    const effectiveFlux = solarFlux * (1 - albedo);
    
    // Base equilibrium temperature
    const baseTemp = Math.pow(effectiveFlux / (4 * stefanBoltzmann), 0.25);
    
    // Generate surface temperature grid
    for (let i = 0; i < resolution; i++) {
      for (let j = 0; j < resolution; j++) {
        const latitude = -90 + (180 * i / (resolution - 1)); // -90° to +90°
        const longitude = -180 + (360 * j / (resolution - 1)); // -180° to +180°
        
        // Convert to Cartesian coordinates on surface
        const latRad = latitude * Math.PI / 180;
        const lonRad = longitude * Math.PI / 180;
        const x = planetRadius * 1000 * Math.cos(latRad) * Math.cos(lonRad);
        const y = planetRadius * 1000 * Math.cos(latRad) * Math.sin(lonRad);
        const z = planetRadius * 1000 * Math.sin(latRad);
        
        // Calculate local solar heating
        const solarAngle = Math.max(0, Math.sin(latRad)); // Simplified day-side heating
        const localFlux = effectiveFlux * solarAngle;
        
        // Local temperature calculation
        let temperature = baseTemp;
        if (localFlux > 0) {
          temperature = Math.pow(localFlux / stefanBoltzmann, 0.25);
        } else {
          temperature = baseTemp * 0.3; // Night side cooling
        }
        
        // Atmospheric effects
        if (atmospherePresent) {
          const greenhouseEffect = 1.2; // Simplified greenhouse warming
          const thermalInertia = 0.8; // Atmospheric heat redistribution
          temperature *= greenhouseEffect;
          temperature = baseTemp * thermalInertia + temperature * (1 - thermalInertia);
        }
        
        // Latitude-dependent variations
        const latitudeEffect = 1 - 0.3 * Math.pow(Math.abs(latitude) / 90, 2);
        temperature *= latitudeEffect;
        
        gridPoints.push({
          position: { x, y, z },
          value: temperature,
          intensity: (temperature - 100) / 400, // Normalize for visualization (100K - 500K range)
          metadata: {
            latitude,
            longitude,
            solarAngle,
            localFlux
          }
        });
      }
    }
    
    const dataRange = this.calculateDataRange(gridPoints);
    
    return {
      type: 'temperature_map',
      data: gridPoints,
      metadata: {
        resolution,
        bounds,
        generatedAt: new Date(),
        dataRange,
        units: 'Kelvin',
        colorScale: this.createTemperatureColorScale()
      },
      additionalData: {
        baseTemperature: baseTemp,
        solarFlux,
        albedo,
        atmospherePresent
      }
    };
  }

  /**
   * Calculate radiation belt intensity using Gaussian distribution
   */
  private calculateBeltIntensity(radius: number, innerR: number, outerR: number, peakR: number): number {
    if (radius < innerR || radius > outerR) return 0;
    
    const sigma = (outerR - innerR) / 6; // Standard deviation
    const gaussian = Math.exp(-Math.pow(radius - peakR, 2) / (2 * sigma * sigma));
    return gaussian;
  }

  /**
   * Calculate dipole magnetic field strength
   */
  private calculateDipoleFieldStrength(position: Position3D, magneticMoment: number, tiltAngle: number): number {
    const { x, y, z } = position;
    const r = Math.sqrt(x * x + y * y + z * z);
    
    if (r === 0) return 0;
    
    // Simplified dipole field calculation
    // B = (μ₀/4π) * (m/r³) * √(1 + 3cos²θ)
    const mu0 = 4 * Math.PI * 1e-7;
    const cosTheta = z / r; // Assuming dipole aligned with z-axis initially
    
    // Apply tilt
    const tiltRad = tiltAngle * Math.PI / 180;
    const adjustedCosTheta = cosTheta * Math.cos(tiltRad) + (x / r) * Math.sin(tiltRad);
    
    const fieldStrength = (mu0 / (4 * Math.PI)) * (magneticMoment / Math.pow(r, 3)) * 
                         Math.sqrt(1 + 3 * adjustedCosTheta * adjustedCosTheta);
    
    return fieldStrength;
  }

  /**
   * Trace a magnetic field line
   */
  private traceFieldLine(
    planetRadius: number,
    startLatitude: number,
    magneticMoment: number,
    tiltAngle: number,
    maxSteps: number
  ): MagneticFieldLine {
    const points: Position3D[] = [];
    const fieldStrength: number[] = [];
    
    // Start at planet surface
    const latRad = startLatitude * Math.PI / 180;
    let position = {
      x: planetRadius * Math.cos(latRad),
      y: 0,
      z: planetRadius * Math.sin(latRad)
    };
    
    const stepSize = planetRadius * 0.1; // 10% of planet radius
    
    for (let step = 0; step < maxSteps; step++) {
      points.push({ ...position });
      
      const fieldMagnitude = this.calculateDipoleFieldStrength(position, magneticMoment, tiltAngle);
      fieldStrength.push(fieldMagnitude);
      
      // Calculate field direction (simplified)
      const r = Math.sqrt(position.x * position.x + position.y * position.y + position.z * position.z);
      if (r > planetRadius * 20) break; // Stop if too far from planet
      
      // Simple field line tracing (dipole approximation)
      const cosTheta = position.z / r;
      const direction = {
        x: -3 * position.x * position.z / (r * r),
        y: -3 * position.y * position.z / (r * r),
        z: (2 * position.z * position.z - position.x * position.x - position.y * position.y) / (r * r)
      };
      
      // Normalize direction
      const dirMagnitude = Math.sqrt(direction.x * direction.x + direction.y * direction.y + direction.z * direction.z);
      if (dirMagnitude === 0) break;
      
      direction.x /= dirMagnitude;
      direction.y /= dirMagnitude;
      direction.z /= dirMagnitude;
      
      // Move along field line
      position.x += direction.x * stepSize;
      position.y += direction.y * stepSize;
      position.z += direction.z * stepSize;
      
      // Check if we've returned to planet surface
      const currentR = Math.sqrt(position.x * position.x + position.y * position.y + position.z * position.z);
      if (currentR <= planetRadius * 1.1) break;
    }
    
    return {
      points,
      fieldStrength,
      closed: points.length > 10 && 
              Math.sqrt(Math.pow(points[0].x - points[points.length - 1].x, 2) +
                       Math.pow(points[0].y - points[points.length - 1].y, 2) +
                       Math.pow(points[0].z - points[points.length - 1].z, 2)) < planetRadius,
      type: 'closed'
    };
  }

  /**
   * Calculate data range for normalization
   */
  private calculateDataRange(gridPoints: GridPoint3D[]): { min: number; max: number } {
    if (gridPoints.length === 0) return { min: 0, max: 1 };
    
    const values = gridPoints.map(point => point.value);
    return {
      min: Math.min(...values),
      max: Math.max(...values)
    };
  }

  /**
   * Create color scale for radiation data
   */
  private createRadiationColorScale(): ColorScale {
    return {
      type: 'logarithmic',
      range: { min: 1e3, max: 1e7 },
      colors: [
        { value: 0.0, color: { r: 0, g: 0, b: 128, a: 0.1 } },     // Dark blue (low)
        { value: 0.3, color: { r: 0, g: 128, b: 255, a: 0.3 } },   // Blue
        { value: 0.6, color: { r: 255, g: 255, b: 0, a: 0.6 } },   // Yellow
        { value: 0.8, color: { r: 255, g: 128, b: 0, a: 0.8 } },   // Orange
        { value: 1.0, color: { r: 255, g: 0, b: 0, a: 1.0 } }      // Red (high)
      ]
    };
  }

  /**
   * Create color scale for magnetic field data
   */
  private createMagneticFieldColorScale(): ColorScale {
    return {
      type: 'logarithmic',
      range: { min: 1e-12, max: 1e-6 },
      colors: [
        { value: 0.0, color: { r: 128, g: 0, b: 128, a: 0.1 } },   // Purple (weak)
        { value: 0.4, color: { r: 0, g: 0, b: 255, a: 0.4 } },     // Blue
        { value: 0.7, color: { r: 0, g: 255, b: 255, a: 0.7 } },   // Cyan
        { value: 1.0, color: { r: 255, g: 255, b: 255, a: 1.0 } }  // White (strong)
      ]
    };
  }

  /**
   * Create color scale for temperature data
   */
  private createTemperatureColorScale(): ColorScale {
    return {
      type: 'linear',
      range: { min: 100, max: 500 },
      colors: [
        { value: 0.0, color: { r: 0, g: 0, b: 255, a: 0.8 } },     // Blue (cold)
        { value: 0.2, color: { r: 0, g: 255, b: 255, a: 0.8 } },   // Cyan
        { value: 0.4, color: { r: 0, g: 255, b: 0, a: 0.8 } },     // Green
        { value: 0.6, color: { r: 255, g: 255, b: 0, a: 0.8 } },   // Yellow
        { value: 0.8, color: { r: 255, g: 128, b: 0, a: 0.8 } },   // Orange
        { value: 1.0, color: { r: 255, g: 0, b: 0, a: 0.8 } }      // Red (hot)
      ]
    };
  }
}