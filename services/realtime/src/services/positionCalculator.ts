import { Coordinates, Position, CelestialObject } from '@cosmic-explorer/types';

export class PositionCalculator {
  // Calculate position based on orbital elements and current time
  static calculatePosition(object: CelestialObject, timestamp: Date = new Date()): Position {
    if (!object.orbitalData) {
      throw new Error('Object must have orbital data to calculate position');
    }

    const { orbitalData } = object;
    const timeSinceEpoch = timestamp.getTime();
    
    // Mean anomaly (simplified calculation)
    const meanAnomaly = this.calculateMeanAnomaly(orbitalData.orbitalPeriod, timeSinceEpoch);
    
    // Eccentric anomaly (simplified Kepler's equation solution)
    const eccentricAnomaly = this.solveKeplersEquation(meanAnomaly, orbitalData.eccentricity);
    
    // True anomaly
    const trueAnomaly = this.calculateTrueAnomaly(eccentricAnomaly, orbitalData.eccentricity);
    
    // Distance from focus
    const radius = orbitalData.semiMajorAxis * (1 - orbitalData.eccentricity * Math.cos(eccentricAnomaly));
    
    // Position in orbital plane
    const xOrbital = radius * Math.cos(trueAnomaly);
    const yOrbital = radius * Math.sin(trueAnomaly);
    
    // Transform to 3D coordinates (simplified - assuming inclination affects only z)
    const inclinationRad = orbitalData.inclination * Math.PI / 180;
    
    const x = xOrbital;
    const y = yOrbital * Math.cos(inclinationRad);
    const z = yOrbital * Math.sin(inclinationRad);
    
    // Convert to spherical coordinates (right ascension, declination, distance)
    const coordinates = this.cartesianToSpherical(x, y, z);
    
    // Calculate velocity (simplified)
    const velocity = this.calculateVelocity(orbitalData, radius);
    
    return {
      objectId: object.id,
      coordinates,
      timestamp,
      velocity
    };
  }

  private static calculateMeanAnomaly(orbitalPeriod: number, timestamp: number): number {
    // Simplified: assume epoch at J2000.0 (2000-01-01 12:00 UTC)
    const j2000Epoch = new Date('2000-01-01T12:00:00Z').getTime();
    const daysSinceEpoch = (timestamp - j2000Epoch) / (1000 * 60 * 60 * 24);
    
    // Mean motion (radians per day)
    const meanMotion = (2 * Math.PI) / orbitalPeriod;
    
    // Mean anomaly
    return (meanMotion * daysSinceEpoch) % (2 * Math.PI);
  }

  private static solveKeplersEquation(meanAnomaly: number, eccentricity: number, tolerance: number = 1e-6): number {
    // Newton-Raphson method to solve Kepler's equation: M = E - e*sin(E)
    let eccentricAnomaly = meanAnomaly; // Initial guess
    
    for (let i = 0; i < 10; i++) {
      const delta = (eccentricAnomaly - eccentricity * Math.sin(eccentricAnomaly) - meanAnomaly) /
                   (1 - eccentricity * Math.cos(eccentricAnomaly));
      
      eccentricAnomaly -= delta;
      
      if (Math.abs(delta) < tolerance) {
        break;
      }
    }
    
    return eccentricAnomaly;
  }

  private static calculateTrueAnomaly(eccentricAnomaly: number, eccentricity: number): number {
    // True anomaly from eccentric anomaly
    const beta = eccentricity / (1 + Math.sqrt(1 - eccentricity * eccentricity));
    return eccentricAnomaly + 2 * Math.atan(beta * Math.sin(eccentricAnomaly) / (1 - beta * Math.cos(eccentricAnomaly)));
  }

  private static cartesianToSpherical(x: number, y: number, z: number): Coordinates {
    const distance = Math.sqrt(x * x + y * y + z * z);
    
    // Right ascension (in degrees)
    let rightAscension = Math.atan2(y, x) * 180 / Math.PI;
    if (rightAscension < 0) rightAscension += 360;
    
    // Declination (in degrees)
    const declination = Math.asin(z / distance) * 180 / Math.PI;
    
    return {
      rightAscension,
      declination,
      distance
    };
  }

  private static calculateVelocity(orbitalData: any, radius: number): { x: number; y: number; z: number } {
    // Simplified velocity calculation using vis-viva equation
    // v = sqrt(GM * (2/r - 1/a))
    // Using arbitrary units for demonstration
    const GM = 1; // Gravitational parameter (arbitrary units)
    const velocityMagnitude = Math.sqrt(GM * (2 / radius - 1 / orbitalData.semiMajorAxis));
    
    // Simplified: assume velocity is perpendicular to radius vector
    return {
      x: -velocityMagnitude * 0.1,
      y: velocityMagnitude * 0.9,
      z: 0
    };
  }

  // Interpolate position between two known positions
  static interpolatePosition(pos1: Position, pos2: Position, targetTime: Date): Position {
    const time1 = pos1.timestamp.getTime();
    const time2 = pos2.timestamp.getTime();
    const target = targetTime.getTime();
    
    if (target <= time1) return pos1;
    if (target >= time2) return pos2;
    
    const fraction = (target - time1) / (time2 - time1);
    
    // Linear interpolation of coordinates
    const coordinates = {
      rightAscension: pos1.coordinates.rightAscension + 
                      fraction * (pos2.coordinates.rightAscension - pos1.coordinates.rightAscension),
      declination: pos1.coordinates.declination + 
                   fraction * (pos2.coordinates.declination - pos1.coordinates.declination),
      distance: pos1.coordinates.distance + 
                fraction * (pos2.coordinates.distance - pos1.coordinates.distance)
    };
    
    // Interpolate velocity if available
    let velocity;
    if (pos1.velocity && pos2.velocity) {
      velocity = {
        x: pos1.velocity.x + fraction * (pos2.velocity.x - pos1.velocity.x),
        y: pos1.velocity.y + fraction * (pos2.velocity.y - pos1.velocity.y),
        z: pos1.velocity.z + fraction * (pos2.velocity.z - pos1.velocity.z)
      };
    }
    
    return {
      objectId: pos1.objectId,
      coordinates,
      timestamp: targetTime,
      velocity
    };
  }

  // Calculate distance between two positions
  static calculateDistance(pos1: Position, pos2: Position): number {
    const dx = pos1.coordinates.distance * Math.cos(pos1.coordinates.declination * Math.PI / 180) * 
               Math.cos(pos1.coordinates.rightAscension * Math.PI / 180) -
               pos2.coordinates.distance * Math.cos(pos2.coordinates.declination * Math.PI / 180) * 
               Math.cos(pos2.coordinates.rightAscension * Math.PI / 180);
    
    const dy = pos1.coordinates.distance * Math.cos(pos1.coordinates.declination * Math.PI / 180) * 
               Math.sin(pos1.coordinates.rightAscension * Math.PI / 180) -
               pos2.coordinates.distance * Math.cos(pos2.coordinates.declination * Math.PI / 180) * 
               Math.sin(pos2.coordinates.rightAscension * Math.PI / 180);
    
    const dz = pos1.coordinates.distance * Math.sin(pos1.coordinates.declination * Math.PI / 180) -
               pos2.coordinates.distance * Math.sin(pos2.coordinates.declination * Math.PI / 180);
    
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }
}
