import { OrbitalData, Position3D } from '@cosmic-explorer/types';

/**
 * Orbital mechanics constants
 */
export const ORBITAL_CONSTANTS = {
  GRAVITATIONAL_CONSTANT: 6.67430e-11, // m³ kg⁻¹ s⁻²
  ASTRONOMICAL_UNIT: 1.496e11, // meters
  SOLAR_MASS: 1.989e30, // kg
  EARTH_MASS: 5.972e24, // kg
  SECONDS_PER_DAY: 86400,
  DEGREES_TO_RADIANS: Math.PI / 180,
  RADIANS_TO_DEGREES: 180 / Math.PI,
} as const;

/**
 * Orbital elements for complete orbit description
 */
export interface OrbitalElements {
  semiMajorAxis: number; // a (AU)
  eccentricity: number; // e (0-1)
  inclination: number; // i (degrees)
  longitudeOfAscendingNode: number; // Ω (degrees)
  argumentOfPeriapsis: number; // ω (degrees)
  meanAnomalyAtEpoch: number; // M₀ (degrees)
  epoch: Date; // reference time
}

/**
 * Orbital state vector (position and velocity)
 */
export interface OrbitalStateVector {
  position: Position3D; // meters
  velocity: Position3D; // m/s
  timestamp: Date;
}

/**
 * Trajectory prediction result
 */
export interface TrajectoryPrediction {
  positions: OrbitalStateVector[];
  period: number; // orbital period in days
  apoapsis: number; // maximum distance (AU)
  periapsis: number; // minimum distance (AU)
  meanMotion: number; // degrees per day
  eccentricAnomaly: number[]; // for each position
  trueAnomaly: number[]; // for each position
}

/**
 * Gravitational interaction between multiple bodies
 */
export interface GravitationalBody {
  id: string;
  name: string;
  mass: number; // kg
  position: Position3D; // meters
  velocity: Position3D; // m/s
}

/**
 * N-body simulation result
 */
export interface NBodySimulationResult {
  bodies: GravitationalBody[];
  timeStep: number; // seconds
  totalTime: number; // seconds
  trajectories: Map<string, OrbitalStateVector[]>;
  energyConservation: number[]; // total energy at each step
}

/**
 * Service for orbital mechanics calculations and simulations
 */
export class OrbitalMechanicsService {
  /**
   * Calculate orbital period using Kepler's Third Law
   * T² = (4π²/GM) * a³
   */
  public calculateOrbitalPeriod(semiMajorAxisAU: number, centralMassKg: number): number {
    const semiMajorAxisM = semiMajorAxisAU * ORBITAL_CONSTANTS.ASTRONOMICAL_UNIT;
    const GM = ORBITAL_CONSTANTS.GRAVITATIONAL_CONSTANT * centralMassKg;
    
    const periodSeconds = 2 * Math.PI * Math.sqrt(Math.pow(semiMajorAxisM, 3) / GM);
    return periodSeconds / ORBITAL_CONSTANTS.SECONDS_PER_DAY; // Convert to days
  }

  /**
   * Calculate mean motion (degrees per day)
   */
  public calculateMeanMotion(semiMajorAxisAU: number, centralMassKg: number): number {
    const period = this.calculateOrbitalPeriod(semiMajorAxisAU, centralMassKg);
    return 360 / period; // degrees per day
  }

  /**
   * Solve Kepler's equation for eccentric anomaly
   * M = E - e * sin(E)
   */
  public solveKeplersEquation(meanAnomalyDeg: number, eccentricity: number, tolerance = 1e-8): number {
    const M = meanAnomalyDeg * ORBITAL_CONSTANTS.DEGREES_TO_RADIANS;
    let E = M; // Initial guess
    
    // Newton-Raphson iteration
    for (let i = 0; i < 100; i++) {
      const f = E - eccentricity * Math.sin(E) - M;
      const fp = 1 - eccentricity * Math.cos(E);
      const deltaE = f / fp;
      
      E -= deltaE;
      
      if (Math.abs(deltaE) < tolerance) {
        break;
      }
    }
    
    return E * ORBITAL_CONSTANTS.RADIANS_TO_DEGREES;
  }

  /**
   * Calculate true anomaly from eccentric anomaly
   */
  public calculateTrueAnomaly(eccentricAnomalyDeg: number, eccentricity: number): number {
    const E = eccentricAnomalyDeg * ORBITAL_CONSTANTS.DEGREES_TO_RADIANS;
    
    const cosNu = (Math.cos(E) - eccentricity) / (1 - eccentricity * Math.cos(E));
    const sinNu = (Math.sqrt(1 - eccentricity * eccentricity) * Math.sin(E)) / (1 - eccentricity * Math.cos(E));
    
    const nu = Math.atan2(sinNu, cosNu);
    return nu * ORBITAL_CONSTANTS.RADIANS_TO_DEGREES;
  }

  /**
   * Calculate orbital radius at given true anomaly
   */
  public calculateOrbitalRadius(semiMajorAxisAU: number, eccentricity: number, trueAnomalyDeg: number): number {
    const nu = trueAnomalyDeg * ORBITAL_CONSTANTS.DEGREES_TO_RADIANS;
    return semiMajorAxisAU * (1 - eccentricity * eccentricity) / (1 + eccentricity * Math.cos(nu));
  }

  /**
   * Convert orbital elements to Cartesian coordinates
   */
  public orbitalElementsToCartesian(elements: OrbitalElements, centralMassKg: number, timeFromEpoch: number): OrbitalStateVector {
    // Calculate mean anomaly at given time
    const meanMotion = this.calculateMeanMotion(elements.semiMajorAxis, centralMassKg);
    const meanAnomaly = elements.meanAnomalyAtEpoch + meanMotion * timeFromEpoch;
    
    // Solve for eccentric anomaly
    const eccentricAnomaly = this.solveKeplersEquation(meanAnomaly, elements.eccentricity);
    
    // Calculate true anomaly
    const trueAnomaly = this.calculateTrueAnomaly(eccentricAnomaly, elements.eccentricity);
    
    // Calculate orbital radius
    const radius = this.calculateOrbitalRadius(elements.semiMajorAxis, elements.eccentricity, trueAnomaly);
    
    // Convert to radians for calculations
    const nu = trueAnomaly * ORBITAL_CONSTANTS.DEGREES_TO_RADIANS;
    const omega = elements.argumentOfPeriapsis * ORBITAL_CONSTANTS.DEGREES_TO_RADIANS;
    const Omega = elements.longitudeOfAscendingNode * ORBITAL_CONSTANTS.DEGREES_TO_RADIANS;
    const i = elements.inclination * ORBITAL_CONSTANTS.DEGREES_TO_RADIANS;
    
    // Position in orbital plane
    const radiusM = radius * ORBITAL_CONSTANTS.ASTRONOMICAL_UNIT;
    const xOrb = radiusM * Math.cos(nu);
    const yOrb = radiusM * Math.sin(nu);
    const zOrb = 0;
    
    // Velocity in orbital plane
    const GM = ORBITAL_CONSTANTS.GRAVITATIONAL_CONSTANT * centralMassKg;
    const h = Math.sqrt(GM * elements.semiMajorAxis * ORBITAL_CONSTANTS.ASTRONOMICAL_UNIT * (1 - elements.eccentricity * elements.eccentricity));
    const vxOrb = -(h / radiusM) * Math.sin(nu);
    const vyOrb = (h / radiusM) * (elements.eccentricity + Math.cos(nu));
    const vzOrb = 0;
    
    // Rotation matrices for 3D transformation
    const cosOmega = Math.cos(omega);
    const sinOmega = Math.sin(omega);
    const cosBigOmega = Math.cos(Omega);
    const sinBigOmega = Math.sin(Omega);
    const cosI = Math.cos(i);
    const sinI = Math.sin(i);
    
    // Transform to 3D coordinates
    const position: Position3D = {
      x: (cosOmega * cosBigOmega - sinOmega * sinBigOmega * cosI) * xOrb + 
         (-sinOmega * cosBigOmega - cosOmega * sinBigOmega * cosI) * yOrb,
      y: (cosOmega * sinBigOmega + sinOmega * cosBigOmega * cosI) * xOrb + 
         (-sinOmega * sinBigOmega + cosOmega * cosBigOmega * cosI) * yOrb,
      z: (sinOmega * sinI) * xOrb + (cosOmega * sinI) * yOrb
    };
    
    const velocity: Position3D = {
      x: (cosOmega * cosBigOmega - sinOmega * sinBigOmega * cosI) * vxOrb + 
         (-sinOmega * cosBigOmega - cosOmega * sinBigOmega * cosI) * vyOrb,
      y: (cosOmega * sinBigOmega + sinOmega * cosBigOmega * cosI) * vxOrb + 
         (-sinOmega * sinBigOmega + cosOmega * cosBigOmega * cosI) * vyOrb,
      z: (sinOmega * sinI) * vxOrb + (cosOmega * sinI) * vyOrb
    };
    
    return {
      position,
      velocity,
      timestamp: new Date(elements.epoch.getTime() + timeFromEpoch * ORBITAL_CONSTANTS.SECONDS_PER_DAY * 1000)
    };
  }

  /**
   * Predict trajectory over time
   */
  public predictTrajectory(
    elements: OrbitalElements,
    centralMassKg: number,
    durationDays: number,
    timeStepDays: number = 1
  ): TrajectoryPrediction {
    const positions: OrbitalStateVector[] = [];
    const eccentricAnomaly: number[] = [];
    const trueAnomaly: number[] = [];
    
    const numSteps = Math.ceil(durationDays / timeStepDays);
    
    for (let i = 0; i <= numSteps; i++) {
      const timeFromEpoch = i * timeStepDays;
      const state = this.orbitalElementsToCartesian(elements, centralMassKg, timeFromEpoch);
      positions.push(state);
      
      // Calculate anomalies for this time step
      const meanMotion = this.calculateMeanMotion(elements.semiMajorAxis, centralMassKg);
      const meanAnomaly = elements.meanAnomalyAtEpoch + meanMotion * timeFromEpoch;
      const E = this.solveKeplersEquation(meanAnomaly, elements.eccentricity);
      const nu = this.calculateTrueAnomaly(E, elements.eccentricity);
      
      eccentricAnomaly.push(E);
      trueAnomaly.push(nu);
    }
    
    const period = this.calculateOrbitalPeriod(elements.semiMajorAxis, centralMassKg);
    const meanMotion = this.calculateMeanMotion(elements.semiMajorAxis, centralMassKg);
    const apoapsis = elements.semiMajorAxis * (1 + elements.eccentricity);
    const periapsis = elements.semiMajorAxis * (1 - elements.eccentricity);
    
    return {
      positions,
      period,
      apoapsis,
      periapsis,
      meanMotion,
      eccentricAnomaly,
      trueAnomaly
    };
  }

  /**
   * Simulate N-body gravitational interactions
   */
  public simulateNBodySystem(
    bodies: GravitationalBody[],
    timeStepSeconds: number,
    durationSeconds: number
  ): NBodySimulationResult {
    const numSteps = Math.ceil(durationSeconds / timeStepSeconds);
    const trajectories = new Map<string, OrbitalStateVector[]>();
    const energyConservation: number[] = [];
    
    // Initialize trajectories
    for (const body of bodies) {
      trajectories.set(body.id, [{
        position: { ...body.position },
        velocity: { ...body.velocity },
        timestamp: new Date()
      }]);
    }
    
    // Create working copies of bodies
    const workingBodies = bodies.map(body => ({
      ...body,
      position: { ...body.position },
      velocity: { ...body.velocity }
    }));
    
    // Calculate initial energy
    energyConservation.push(this.calculateSystemEnergy(workingBodies));
    
    // Numerical integration using Verlet method
    for (let step = 1; step <= numSteps; step++) {
      // Calculate forces on each body
      const forces = workingBodies.map(() => ({ x: 0, y: 0, z: 0 }));
      
      for (let i = 0; i < workingBodies.length; i++) {
        for (let j = i + 1; j < workingBodies.length; j++) {
          const force = this.calculateGravitationalForceVector(
            workingBodies[i],
            workingBodies[j]
          );
          
          // Apply Newton's third law
          forces[i].x += force.x;
          forces[i].y += force.y;
          forces[i].z += force.z;
          forces[j].x -= force.x;
          forces[j].y -= force.y;
          forces[j].z -= force.z;
        }
      }
      
      // Update positions and velocities
      for (let i = 0; i < workingBodies.length; i++) {
        const body = workingBodies[i];
        const force = forces[i];
        
        // Calculate acceleration
        const ax = force.x / body.mass;
        const ay = force.y / body.mass;
        const az = force.z / body.mass;
        
        // Update velocity (Verlet integration)
        body.velocity.x += ax * timeStepSeconds;
        body.velocity.y += ay * timeStepSeconds;
        body.velocity.z += az * timeStepSeconds;
        
        // Update position
        body.position.x += body.velocity.x * timeStepSeconds;
        body.position.y += body.velocity.y * timeStepSeconds;
        body.position.z += body.velocity.z * timeStepSeconds;
        
        // Store trajectory point
        const trajectory = trajectories.get(body.id)!;
        trajectory.push({
          position: { ...body.position },
          velocity: { ...body.velocity },
          timestamp: new Date(Date.now() + step * timeStepSeconds * 1000)
        });
      }
      
      // Calculate energy for conservation check
      energyConservation.push(this.calculateSystemEnergy(workingBodies));
    }
    
    return {
      bodies: workingBodies,
      timeStep: timeStepSeconds,
      totalTime: durationSeconds,
      trajectories,
      energyConservation
    };
  }

  /**
   * Calculate gravitational force vector between two bodies
   */
  private calculateGravitationalForceVector(body1: GravitationalBody, body2: GravitationalBody): Position3D {
    const dx = body2.position.x - body1.position.x;
    const dy = body2.position.y - body1.position.y;
    const dz = body2.position.z - body1.position.z;
    
    const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
    
    if (distance === 0) {
      return { x: 0, y: 0, z: 0 };
    }
    
    const forceMagnitude = (ORBITAL_CONSTANTS.GRAVITATIONAL_CONSTANT * body1.mass * body2.mass) / (distance * distance);
    
    // Unit vector from body1 to body2
    const ux = dx / distance;
    const uy = dy / distance;
    const uz = dz / distance;
    
    return {
      x: forceMagnitude * ux,
      y: forceMagnitude * uy,
      z: forceMagnitude * uz
    };
  }

  /**
   * Calculate total energy of the system (kinetic + potential)
   */
  private calculateSystemEnergy(bodies: GravitationalBody[]): number {
    let kineticEnergy = 0;
    let potentialEnergy = 0;
    
    // Calculate kinetic energy
    for (const body of bodies) {
      const v2 = body.velocity.x * body.velocity.x + 
                 body.velocity.y * body.velocity.y + 
                 body.velocity.z * body.velocity.z;
      kineticEnergy += 0.5 * body.mass * v2;
    }
    
    // Calculate potential energy
    for (let i = 0; i < bodies.length; i++) {
      for (let j = i + 1; j < bodies.length; j++) {
        const dx = bodies[j].position.x - bodies[i].position.x;
        const dy = bodies[j].position.y - bodies[i].position.y;
        const dz = bodies[j].position.z - bodies[i].position.z;
        const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
        
        if (distance > 0) {
          potentialEnergy -= (ORBITAL_CONSTANTS.GRAVITATIONAL_CONSTANT * bodies[i].mass * bodies[j].mass) / distance;
        }
      }
    }
    
    return kineticEnergy + potentialEnergy;
  }

  /**
   * Calculate orbital velocity at given position
   */
  public calculateOrbitalVelocity(semiMajorAxisAU: number, radiusAU: number, centralMassKg: number): number {
    const a = semiMajorAxisAU * ORBITAL_CONSTANTS.ASTRONOMICAL_UNIT;
    const r = radiusAU * ORBITAL_CONSTANTS.ASTRONOMICAL_UNIT;
    const GM = ORBITAL_CONSTANTS.GRAVITATIONAL_CONSTANT * centralMassKg;
    
    return Math.sqrt(GM * (2/r - 1/a));
  }

  /**
   * Calculate Hill sphere radius (sphere of gravitational influence)
   */
  public calculateHillSphere(semiMajorAxisAU: number, bodyMassKg: number, centralMassKg: number): number {
    const a = semiMajorAxisAU * ORBITAL_CONSTANTS.ASTRONOMICAL_UNIT;
    return a * Math.pow(bodyMassKg / (3 * centralMassKg), 1/3);
  }

  /**
   * Calculate Roche limit (tidal disruption distance)
   */
  public calculateRocheLimit(primaryRadiusKm: number, primaryMassKg: number, secondaryMassKg: number): number {
    const primaryRadiusM = primaryRadiusKm * 1000;
    const densityRatio = (primaryMassKg / ((4/3) * Math.PI * Math.pow(primaryRadiusM, 3))) /
                        (secondaryMassKg / ((4/3) * Math.PI * Math.pow(primaryRadiusM, 3)));
    
    return 2.44 * primaryRadiusM * Math.pow(densityRatio, 1/3);
  }
}